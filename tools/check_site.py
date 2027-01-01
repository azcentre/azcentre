#!/usr/bin/env python3
"""Read-only consistency check for the AZ Centre static site.

Run from anywhere: python3 tools/check_site.py
Uses only the Python standard library, changes nothing, and exits with 1 if a check fails.
The tools folder is listed in .vercelignore, so it is not published with the website.
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://azcentre.com.sg'
EMAIL = 'admin@azcentre.com.sg'
PHONE = '+6562956430'
UEN = '201803025C'
TAG = 'GT-MQDWK6BG'
RUNTIME_PATHS = {'/_vercel/speed-insights/script.js'}  # served by Vercel, not in the repository

problems = []


def fail(page, message):
    problems.append(f'{page}: {message}')


def block(text, start, end):
    i = text.find(start)
    j = text.find(end, i)
    return re.sub(r'\s+', ' ', text[i:j]).strip() if i >= 0 and j >= 0 else ''


def without_current(text):
    """The menu marks the current page, which is an expected difference."""
    text = re.sub(r'\s*aria-current="[^"]*"', '', text)
    return re.sub(r'\s*class="(?:is-current|current)?"', '', text)


def exists(path):
    path = unquote(path)
    if path in RUNTIME_PATHS:
        return True
    target = ROOT / path.lstrip('/')
    return (target / 'index.html').is_file() if path.endswith('/') else target.is_file()


pages = sorted(p for p in ROOT.rglob('*.html') if '.git' not in p.parts)
html = {str(p.relative_to(ROOT)): p.read_text(encoding='utf-8') for p in pages}

navs, footers, versions, canonicals = {}, {}, {}, {}
for name, text in html.items():
    navs.setdefault(without_current(block(text, '<header', '</header>')), []).append(name)
    footers.setdefault(without_current(block(text, '<footer', '</footer>')), []).append(name)

    for address in set(re.findall(r'[\w.+-]+@azcentre\.com\.sg', text)) - {EMAIL}:
        fail(name, f'unexpected email address {address}')
    for number in set(re.findall(r'href="tel:([^"]+)"', text)) - {PHONE}:
        fail(name, f'unexpected telephone number {number}')
    if UEN not in text:
        fail(name, 'UEN is missing')
    if TAG not in text:
        fail(name, 'website analytics tag is missing')

    for asset, version in re.findall(r'/([\w-]+\.(?:css|js))\?ver=([\d.]+)', text):
        versions.setdefault(asset, {}).setdefault(version, []).append(name)

    for raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
        try:
            json.loads(raw)
        except ValueError as error:
            fail(name, f'structured data is not valid JSON ({error})')

    ids = re.findall(r'\sid="([^"]+)"', text)
    for repeated in sorted({i for i in ids if ids.count(i) > 1}):
        fail(name, f'repeated id "{repeated}"')
    if len(re.findall(r'<h1[\s>]', text)) != 1:
        fail(name, 'does not have exactly one main heading')

    refs = re.findall(r'\s(?:href|src)="([^"]+)"', text)
    for srcset in re.findall(r'\ssrcset="([^"]+)"', text):
        refs += [part.split()[0] for part in srcset.split(',') if part.strip()]
    for ref in set(refs):
        url = urlsplit(ref.replace('&amp;', '&'))
        if ref.startswith('#'):
            if ref != '#' and unquote(ref[1:]) not in ids:
                fail(name, f'link to missing section {ref}')
        elif (not url.scheme and not url.netloc) or f'{url.scheme}://{url.netloc}' == SITE:
            if url.path and not exists(url.path):
                fail(name, f'missing file or page {ref}')

    noindex = bool(re.search(r'<meta[^>]*name="robots"[^>]*noindex', text))
    found = re.search(r'<link rel="canonical" href="([^"]+)"', text)
    canonical = found.group(1) if found else None
    expected = SITE + '/' + (name[:-len('index.html')] if name.endswith('index.html') else name)
    if not noindex:
        canonicals[expected] = name
        if canonical != expected:
            fail(name, f'canonical address is {canonical}, expected {expected}')

for label, groups in (('header', navs), ('footer', footers)):
    if len(groups) > 1:
        usual = max(groups.values(), key=len)
        for names in groups.values():
            if names is not usual:
                fail(', '.join(names), f'{label} differs from the other pages')

for asset, used in versions.items():
    if len(used) > 1:
        fail(asset, f'pages load different versions: {", ".join(sorted(used))}')

tree = ET.parse(ROOT / 'sitemap.xml')
listed = [e.text for e in tree.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
for url in sorted(set(canonicals) - set(listed)):
    fail('sitemap.xml', f'missing {url}')
for url in sorted(set(listed) - set(canonicals)):
    fail('sitemap.xml', f'lists {url}, which is missing or not indexable')
if len(listed) != len(set(listed)):
    fail('sitemap.xml', 'lists a page twice')

config = json.loads((ROOT / 'vercel.json').read_text(encoding='utf-8'))
sources = {r['source'] for r in config.get('redirects', []) if not r.get('has')}
for old in ('/cart/', '/checkout/', '/shop/checkout/', '/my-account/'):
    if old in sources or exists(old):
        fail('vercel.json', f'{old} is an old shop address and should show the not-found page')
for rule in config.get('redirects', []):
    source = rule['source']
    # Vercel adds the final slash before it looks at redirects, so a page rule must be able to match one.
    if config.get('trailingSlash') and not source.endswith(('/', '(.*)')) and '.' not in source:
        fail('vercel.json', f'{source} can never match, because every page address ends with a slash')
    target = rule['destination']
    if target.startswith('/'):
        target, _, section = target.partition('#')
        page = html.get(target.lstrip('/') + 'index.html', '')
        if section and f'id="{section}"' not in page:
            fail('vercel.json', f'{source} redirects to a missing section #{section} on {target}')
        if not exists(target):
            fail('vercel.json', f'{rule["source"]} redirects to a missing page {target}')
        if target in sources:
            fail('vercel.json', f'{rule["source"]} redirects to another redirect {target}')

for url in set(re.findall(r'https://azcentre\.com\.sg(/[^\s)>]*)', (ROOT / 'llms.txt').read_text(encoding='utf-8'))):
    if not exists(url.rstrip('.,;') if not url.endswith('/') else url):
        fail('llms.txt', f'links to a missing page {url}')

if problems:
    print(f'{len(problems)} problem(s) found:')
    print('\n'.join(f'- {p}' for p in problems))
    sys.exit(1)
print(f'All checks passed: {len(html)} pages, {len(listed)} sitemap addresses, {len(config.get("redirects", []))} redirects.')
