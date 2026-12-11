"""Owner-authorized, read-only screening of four PUBLIC repositories.
No private repo, credentials, author emails, metadata values or secret matches are printed.
A clean result is not proof of absence; only reachable Git history and selected media metadata
are covered. Review findings privately, rotate confirmed credentials, never auto-rewrite history.
"""
from collections import Counter
import json
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib

REPOS = ("PsychKarma", "after-hours", "black-terminal", "offline-toolbox")
PRIVATE = re.compile(r'(?i)(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:[a-z]:\\(?:users|documents and settings)\\|/(?:home|Users)/)[^\s<"]+')
GPS = re.compile(r"(?i)^(?:gps(?:latitude|longitude|position)|location(?:-eng)?|com\.apple\.quicktime\.location\.ISO6709)$")
BAD_PATH = re.compile(r"(?i)(?:^|/)(?:\.env(?:\.|$)|\.git(?:/|$)|\.DS_Store$|id_rsa$|id_ed25519$)|\.(?:pem|key|p12|pfx|tfstate|sqlite3?|bak|backup)$")
NOREPLY = re.compile(r"(?i)^(?:\d+\+)?(?:PsychKarma|web-flow)@users\.noreply\.github\.com$")
MAX_BLOB = 32 * 1024 * 1024

def git(repo, *args):
    return subprocess.check_output(["git", "--git-dir", str(repo), *args], stderr=subprocess.DEVNULL)

def text_risk(value):
    return any(not NOREPLY.fullmatch(m.group(0)) for m in PRIVATE.finditer(value))

def png_metadata(data):
    chunks = []
    if not data.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("PNG signature")
    at = 8
    while at + 12 <= len(data):
        n = struct.unpack_from(">I", data, at)[0]
        tag = data[at+4:at+8]
        if at+12+n > len(data):
            raise ValueError("PNG bounds")
        raw = data[at+8:at+8+n]
        if tag == b"tEXt":
            chunks.append(raw.decode("latin1"))
        elif tag == b"zTXt":
            name, payload = raw.split(b"\0", 1)
            chunks.append(name.decode("latin1"))
            chunks.append(zlib.decompressobj().decompress(payload[1:], 1024*1024).decode("latin1", "replace"))
        elif tag == b"iTXt":
            name, payload = raw.split(b"\0",1)
            chunks.append(name.decode("latin1"))
            flag, method, remainder = payload[0], payload[1], payload[2:]
            lang, translated, body = remainder.split(b"\0",2)
            chunks.extend([lang.decode("ascii","replace"),translated.decode("utf-8","replace")])
            if flag:
                body=zlib.decompressobj().decompress(body,1024*1024)
            chunks.append(body.decode("utf-8","replace"))
        elif tag == b"eXIf":
            # EXIF can contain identity, location and camera serial fields. Review privately.
            chunks.append("REVIEW_EXIF")
        at += 12+n
        if tag == b"IEND":
            return chunks
    raise ValueError("PNG missing IEND")

def gif_metadata(data):
    if data[:6] not in (b"GIF87a",b"GIF89a") or len(data)<13:
        raise ValueError("GIF signature")
    at=13 + (3*(2 << (data[10]&7)) if data[10]&128 else 0)
    comments=[]
    def blocks(pos):
        out=[]
        while pos<len(data):
            n=data[pos];pos+=1
            if not n:return b"".join(out),pos
            if pos+n>len(data):raise ValueError("GIF bounds")
            out.append(data[pos:pos+n]);pos+=n
        raise ValueError("GIF blocks")
    while at<len(data):
        kind=data[at];at+=1
        if kind==0x3b:return comments
        if kind==0x21:
            label=data[at];at+=1
            value,at=blocks(at)
            if label==0xfe:comments.append(value.decode("utf-8","replace"))
        elif kind==0x2c:
            if at+9>len(data):raise ValueError("GIF image")
            packed=data[at+8];at+=9
            if packed&128:at+=3*(2 << (packed&7))
            at+=1
            _,at=blocks(at)
        else:raise ValueError("GIF marker")
    raise ValueError("GIF missing trailer")

def media_metadata(data,suffix,tmp):
    if suffix==".png":return png_metadata(data)
    if suffix==".gif":return gif_metadata(data)
    if suffix in (".mp3",".mp4"):
        if not shutil.which("ffprobe"):raise RuntimeError("ffprobe unavailable")
        path=tmp/("media"+suffix);path.write_bytes(data)
        result=subprocess.run(["ffprobe","-v","error","-show_entries","format_tags:stream_tags","-of","json",str(path)],capture_output=True,timeout=30)
        if result.returncode:raise RuntimeError("ffprobe failed")
        j=json.loads(result.stdout)
        tags=[j.get("format",{}).get("tags",{})]+[s.get("tags",{}) for s in j.get("streams",[])]
        return [("REVIEW_LOCATION" if GPS.match(k) else str(v)) for group in tags for k,v in group.items()]
    if suffix==".svg":
        s=data.decode("utf-8")
        return re.findall(r"(?is)<!--.*?-->|<metadata\b[^>]*>.*?</metadata>",s)
    return []

def scan(name,root,scanner):
    repo=root/(name+".git")
    result=subprocess.run(["git","-c","credential.helper=","clone","--mirror","--quiet","https://github.com/PsychKarma/"+name+".git",str(repo)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    if result.returncode:raise RuntimeError("public clone failed")
    commits=git(repo,"log","--all","--format=%an%x00%ae%x00%cn%x00%ce%x00%P").decode("utf-8","replace").splitlines()
    identity_flags=0
    for line in commits:
        fields=line.split("\0")
        if len(fields)!=5:
            identity_flags+=1
            continue
        author, author_email, committer, committer_email, parents = fields
        # GitHub generates a temporary PR merge commit with web-flow's
        # noreply@github.com identity. Accept it ONLY as a merge committer.
        web_merge = committer == "GitHub" and committer_email.lower() == "noreply@github.com" and len(parents.split()) >= 2
        if author != "PsychKarma" or not NOREPLY.fullmatch(author_email) or not ((committer in ("PsychKarma","GitHub") and NOREPLY.fullmatch(committer_email)) or web_merge):
            identity_flags+=1
    objects=git(repo,"rev-list","--objects","--all").decode("utf-8","replace").splitlines()
    suspicious_paths=sum(bool(BAD_PATH.search(line.partition(" ")[2])) for line in objects if " " in line)
    report=root/(name+"-redacted.json")
    # Disable repository-provided config: use the pinned scanner's default embedded rules.
    cfg=root/"empty-config.toml"
    cfg.write_text("[extend]\nuseDefault = true\n",encoding="utf-8")
    run=subprocess.run([scanner,"git","--config",str(cfg),"--log-opts=--all","--redact=100","--no-banner","--report-format=json","--report-path",str(report),"--exit-code=1",str(repo)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=180)
    if run.returncode not in (0,1):raise RuntimeError("scanner failed")
    leaks=json.loads(report.read_text(encoding="utf-8")) if report.exists() else []
    if run.returncode==1 and not leaks:raise RuntimeError("scanner exited without report")
    leak_count=len(leaks or [])
    # Scan unique reachable media blobs, including prior versions, by recorded object path.
    checked=flagged=unverified=0
    unavailable=Counter()
    for item in objects:
        sha,sep,path=item.partition(" ")
        if not sep:continue
        suffix=Path(path).suffix.lower()
        if suffix not in (".png",".gif",".mp3",".mp4",".svg"):continue
        try:
            size=int(git(repo,"cat-file","-s",sha))
            if size>MAX_BLOB:
                unverified+=1;unavailable[suffix+':size_limit']+=1;continue
            values=media_metadata(git(repo,"cat-file","blob",sha),suffix,root)
            checked+=1
            if any(v in ("REVIEW_EXIF","REVIEW_LOCATION") or text_risk(v) for v in values):flagged+=1
        except Exception as exc:
            unverified+=1
            unavailable[suffix+':'+type(exc).__name__]+=1
    print(name+": reachable_commits="+str(len(commits))+" identity_flags="+str(identity_flags)+" suspicious_paths="+str(suspicious_paths)+" secret_findings="+str(leak_count)+" media_checked="+str(checked)+" media_flags="+str(flagged)+" media_unverified="+str(unverified),flush=True)
    if unavailable:
        print(name+': unverified media categories='+json.dumps(dict(sorted(unavailable.items()))),flush=True)
    report.unlink(missing_ok=True)
    return identity_flags+suspicious_paths+leak_count+flagged+unverified

if __name__=="__main__":
    total=0
    with tempfile.TemporaryDirectory(prefix="pk-public-audit-") as directory:
        for name in REPOS:
            try:total+=scan(name,Path(directory),sys.argv[1])
            except Exception as exc:
                print(name+": scan incomplete ("+type(exc).__name__+")",flush=True)
                total+=1
    print("Privacy gate: "+("PASS" if not total else "REVIEW REQUIRED"),flush=True)
    raise SystemExit(bool(total))
