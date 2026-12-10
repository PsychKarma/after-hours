#!/usr/bin/env python3
"""PsychKarma Signal Kit 02. Offline, standard-library-only text/file utilities.
No network, no file modification, no telemetry. Use files you are authorized to read.
"""
import argparse
import base64
import binascii
import hashlib
import json
import sys
from pathlib import Path


def read_bytes(path):
    return sys.stdin.buffer.read() if path == '-' else Path(path).read_bytes()


def stats(data):
    text = data.decode('utf-8')
    return {'bytes': len(data), 'unicode_code_points': len(text), 'words': len(text.split()), 'lines': len(text.splitlines())}


def summarize_logs(data, threshold):
    """Summarize JSONL lab events; repeated failures are review candidates, not attacks."""
    counts, failures, invalid = {}, {}, 0
    for line in data.decode('utf-8').splitlines():
        if not line.strip():
            continue
        try:
            obj = json.loads(line)
            if not isinstance(obj, dict) or not isinstance(obj.get('event'), str) or not isinstance(obj.get('source'), str) or not obj['event'].strip() or not obj['source'].strip():
                raise ValueError('Expected event/source strings')
            event, source = obj['event'], obj['source']
            counts[event] = counts.get(event, 0) + 1
            if event == 'login_failed':
                failures[source] = failures.get(source, 0) + 1
        except (ValueError, TypeError):
            invalid += 1
    return {'event_counts': counts, 'invalid_records': invalid, 'review_candidates': {k:v for k,v in failures.items() if v >= threshold}, 'note': 'Read-only counts for the supplied file, not a time window or proof of attack.'}


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('operation', choices=['hash','json','count','encode','decode','logs'])
    p.add_argument('file', nargs='?', default='-', help='Input file, or - for stdin')
    p.add_argument('--threshold', type=int, default=3, help='Repeated login failure count for logs (default 3)')
    a = p.parse_args(argv)
    if a.threshold < 1:
        p.error('threshold must be positive')
    try:
        data = read_bytes(a.file)
        if a.operation == 'hash':
            print(hashlib.sha256(data).hexdigest())
        elif a.operation == 'json':
            print(json.dumps(json.loads(data.decode('utf-8')), indent=2, ensure_ascii=True, allow_nan=False))
        elif a.operation == 'count':
            print(json.dumps(stats(data), indent=2))
        elif a.operation == 'encode':
            print(base64.b64encode(data).decode('ascii'))
        elif a.operation == 'decode':
            sys.stdout.buffer.write(base64.b64decode(b''.join(data.split()), validate=True))
        elif a.operation == 'logs':
            print(json.dumps(summarize_logs(data, a.threshold), indent=2, ensure_ascii=True))
    except (OSError, ValueError, UnicodeError, binascii.Error) as e:
        print(f'Signal Kit: {e}', file=sys.stderr)
        return 2
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
