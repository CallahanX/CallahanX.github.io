#!/usr/bin/env python3
"""Sitenin tam adresini tek seferde değiştirir (örneğin yeni domain alınınca).

    python3 araclar/adres.py https://ornek.com

Paylaşım etiketleri (og:url, og:image), canonical, sitemap.xml ve robots.txt
tam adres ister; hepsi buradan güncellenir. KVKK metninde kalın yazılan alan
adı da değişir. Başka bağlantılara (örneğin /grid/ sitesi) dokunmaz.
"""
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parent.parent
# Yalnızca bu satırlardaki adres değişir
SATIR = re.compile(r'rel="canonical"|property="og:(?:url|image)"|<loc>|^Sitemap:')


def main():
    yeni = sys.argv[1].rstrip('/') if len(sys.argv) == 2 else ''
    if not re.fullmatch(r'https://[a-z0-9-]+(\.[a-z0-9-]+)+', yeni):
        sys.exit('Kullanım: python3 araclar/adres.py https://ornek.com')
    eski = re.search(r'^Sitemap: (.+)/sitemap\.xml$', (KOK / 'robots.txt').read_text('utf-8'), re.M).group(1)
    toplam = 0
    for dosya in sorted([*KOK.glob('*.html'), KOK / 'sitemap.xml', KOK / 'robots.txt']):
        satirlar = dosya.read_bytes().decode('utf-8').splitlines(keepends=True)
        n = 0
        for i, s in enumerate(satirlar):
            y = s.replace(eski + '/', yeni + '/') if SATIR.search(s) else s
            y = y.replace(f'<b>{eski[8:]}</b>', f'<b>{yeni[8:]}</b>')   # yasal.html
            if y != s:
                satirlar[i] = y
                n += 1
        if n:
            dosya.write_bytes(''.join(satirlar).encode('utf-8'))
            print(f'{dosya.name}: {n} satır')
        toplam += n
    print(f'{eski} -> {yeni} ({toplam} satır)')


if __name__ == '__main__':
    main()
