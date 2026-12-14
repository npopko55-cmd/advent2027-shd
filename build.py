#!/usr/bin/env python3
"""python3 build.py -> index.html. Тексты в page.src.html; окошки, цены и виджеты здесь, вверху."""
import pathlib, re, time
here = pathlib.Path(__file__).parent

# Картинки уже лежат в Тильде на walk-walk.ru (новогодний блок главной), берём уменьшенные копии thb.tildacdn
T = 'https://thb.tildacdn.com/'
IMG = {
    'IMG_DOOR': T + 'tila3033-3937-4563-b838-326133366432/-/resize/360x/__-.png',          # закрытая дверца
    'IMG_GIFT': T + 'tila3666-6638-4635-b263-623035623231/-/resize/480x/__-__.png',        # открытая дверца с подарком
    'IMG_TREE': T + 'tila3039-6638-4165-a665-376234393430/-/resize/480x/_ChatGPT_14__2026__1.png',
    'IMG_BOLT': T + 'tila6337-6436-4339-b434-633531333634/-/resize/300x/____.png',         # игрушка-молния
    'IMG_BOW': T + 'tila3938-6336-4663-b363-643666393333/-/resize/560x/______1.png',       # бант с ветками
    'IMG_GARLAND': T + 'tila6535-3330-4661-a634-333836373134/-/resize/1000x/____.png',     # гирлянда
    'IC_MUSIC': 'https://static.tildacdn.com/tila3133-6365-4238-b334-366161653562/03-music-yellow.png',
    'IC_ROCKET': 'https://static.tildacdn.com/tila3033-6138-4139-a336-663737666134/04-rocket-yellow.png',
    'IC_MAGIC': 'https://static.tildacdn.com/tila3162-3935-4333-a533-616265313837/06-magic-yellow.png',
    'IC_CHATY': 'https://static.tildacdn.com/tila3764-3939-4366-b463-393336386133/05-chat-yellow.png',
}
# Иконки списка «Что внутри» — те же svg, что на главной walk-walk.ru
SVG = lambda body: f'<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">{body}</svg>'
IC = {
    'IC_STEPS': SVG('<g transform="translate(19 36) rotate(-23)"><path d="M-9-3C-10-8-10-15-6-19C-3-23 4-23 7-19C11-15 10-9 7-3L5 2H-6Z"/><rect x="-6" y="6" width="12" height="13" rx="4"/></g><g transform="translate(44 23) rotate(23)"><path d="M-9-3C-10-8-10-15-6-19C-3-23 4-23 7-19C11-15 10-9 7-3L5 2H-6Z"/><rect x="-6" y="6" width="12" height="13" rx="4"/></g>'),
    'IC_CREATIVE': SVG('<path d="M10 40 39 11l14 14-29 29-16 4a2 2 0 0 1-2-2l4-16Zm2 7-2 7 7-2Z" fill-rule="evenodd"/><path d="m42 8 3-3a6 6 0 0 1 8 0l6 6a6 6 0 0 1 0 8l-3 3Z"/>'),
    'IC_HOLIDAY': SVG('<path fill-rule="evenodd" d="M21 19v-3a11 11 0 0 1 22 0v3h8a5 5 0 0 1 5 4l4 29a6 6 0 0 1-6 7H10a6 6 0 0 1-6-7l4-29a5 5 0 0 1 5-4Zm6 0h10v-3a5 5 0 0 0-10 0Zm5 10 3.2 7.8 8.4.7-6.4 5.5 2 8.2-7.2-4.4-7.2 4.4 2-8.2-6.4-5.5 8.4-.7Z"/>'),
    'IC_CHAT': SVG('<path fill-rule="evenodd" d="M32 6C15.4 6 3 16.8 3 30c0 7.3 3.7 13.6 9.5 17.9L8 58a1.5 1.5 0 0 0 2 2l13.2-7.2c2.8.8 5.7 1.2 8.8 1.2 16.6 0 29-10.8 29-24S48.6 6 32 6Zm0 33.5c-2-1.6-12-8-12-14.1 0-7.1 8.7-9.2 12-3.1 3.3-6.1 12-4 12 3.1 0 6.1-10 12.5-12 14.1Z"/>'),
    'IC_SACK': SVG('<path d="M23 18 14 8a3 3 0 0 1 3-5l9 3 6-4 6 4 9-3a3 3 0 0 1 3 5l-9 10Z"/><rect x="20" y="21" width="24" height="5" rx="2.5"/><path fill-rule="evenodd" d="M22 29h20c9 7 16 16 16 23 0 7-7 9-26 9S6 59 6 52c0-7 7-16 16-23Zm10 8 2.8 6.5 7 .6-5.3 4.6 1.6 6.8-6.1-3.7-6.1 3.7 1.6-6.8-5.3-4.6 7-.6Z"/>'),
}
FLAKE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg>'
LOCK = '<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M208 80h-32V56a48 48 0 0 0-96 0v24H48a16 16 0 0 0-16 16v112a16 16 0 0 0 16 16h160a16 16 0 0 0 16-16V96a16 16 0 0 0-16-16ZM96 56a32 32 0 0 1 64 0v24H96Zm112 152H48V96h160Z"/></svg>'

# Открытые окошки (тексты Димы #1901283), вразброс
OPEN = {22: ('Шагаем под Ротару', 'Белая зима'), 25: ('Шагаем под Губина', 'Зима-холода'),
        27: ('Шагаем под Блестящих', 'Хлопушки'), 30: ('Шагаем под Betsy', 'Под Новый Год')}
TARIFFS = [  # виджеты адвента GetCourse
    ('1m', '1&nbsp;месяц', '1&nbsp;800', '1700336', '12bd777984ec293625442c7fce9c45bc3118578d'),
    ('3m', '3&nbsp;месяца', '3&nbsp;400', '1700337', '42da2223ca06e0dfa026de8451c74c092c020aa1'),
    ('6m', '6&nbsp;месяцев', '4&nbsp;600', '1700339', 'cda174b22f3f12eb97bf8d0b72bc470972a4d818'),
    ('12m', '12&nbsp;месяцев', '6&nbsp;400', '1700340', 'd761dbcd81260c9379240d0076b5a5cab5b47548'),
]

cells = []
for d in range(21, 32):
    if d in OPEN:
        k, s = OPEN[d]
        cells.append(f'<li class="win win--open win--d{d}"><span class="win__d">{d}</span><span class="win__leaf" aria-hidden="true"></span><span class="win__txt"><span class="win__k">{k}</span><b class="win__s">{s}</b></span></li>')
    elif d == 31:
        cells.append(f'<li class="win win--31"><img class="win__door" src="{IMG["IMG_DOOR"]}" alt="" aria-hidden="true"><span class="win__d">31</span><span class="win__lock">{LOCK}</span></li>')
    else:
        cells.append(f'<li class="win win--d{d}"><img class="win__door" src="{IMG["IMG_DOOR"]}" alt="" aria-hidden="true" loading="lazy"><span class="win__d">{d}</span></li>')
cells.insert(5, f'<li class="win win--tree" aria-hidden="true"><img src="{IMG["IMG_TREE"]}" alt="" loading="lazy"></li>')

rows = ''.join(f'''<li class="row"><p class="row__name">Адвент-календарь +&nbsp;<span class="dotted club-open" role="button" tabindex="0" aria-haspopup="dialog" aria-controls="clubDlg">полный доступ в&nbsp;клуб «Шагай&nbsp;дома»</span></p><p class="row__price">{t} за&nbsp;<b>{p}&nbsp;₽</b></p><button type="button" class="btn btn--red pay-open" data-id="{i}" data-title="{t} за&nbsp;{p}&nbsp;₽" data-widget="{w}" data-sid="{s}">к&nbsp;оформлению <span class="btn__arrow" aria-hidden="true"></span></button></li>''' for i, t, p, w, s in TARIFFS)

tape = ' • '.join(['Новогодний адвент', '21–31 декабря'] * 12)
out = (here/'page.src.html').read_text()
for k, v in {**IMG, **IC, 'FLAKE': FLAKE, 'CAL': ''.join(cells), 'ROWS': rows, 'TAPE': tape,
             'LOGO': '<a class="logo" href="https://walk-walk.ru" aria-label="Шагай Дома">' + (here/'tools/logo.svg').read_text() + '</a>',
             'FOOTER': (here/'tools/footer.html').read_text(), 'V': time.strftime('%m%d%H%M')}.items():
    out = out.replace('{{' + k + '}}', v)
assert '{{' not in out, re.findall(r'\{\{\w+\}\}', out)
(here/'index.html').write_text(out)
print('index.html', len(out))
