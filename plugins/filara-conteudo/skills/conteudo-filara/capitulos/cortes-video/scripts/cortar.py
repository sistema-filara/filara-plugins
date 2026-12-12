#!/usr/bin/env python3
"""Corte vertical 1080x1920 com legenda na identidade Filara.

Uso: python cortar.py config.json
Todos os tempos do config sao segundos do video de entrada. Formato em ../CAPITULO.md.
"""
import json, os, shutil, subprocess, sys, urllib.request

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTES = os.path.join(SKILL, 'assets', 'fonts')
VIOLETA = '0x1A1030'
B = '\\'
AMARELO = '&H34CBF8&'
ROXO = '&HD62B7A&'
RESPIRO = 1.2  # segundos de tela parada depois da ultima fala


def baixar_fontes():
    os.makedirs(FONTES, exist_ok=True)
    for peso in ('ExtraBold', 'Bold'):
        destino = os.path.join(FONTES, f'Montserrat-{peso}.ttf')
        if not os.path.exists(destino):
            urllib.request.urlretrieve(
                f'https://github.com/JulietaUla/Montserrat/raw/master/fonts/ttf/Montserrat-{peso}.ttf', destino)


def tempo(s):
    s = max(0, s)
    return f'{int(s // 3600)}:{int(s // 60) % 60:02d}:{s % 60:05.2f}'


def cor(texto, destaque, base):
    """*trecho* vira a cor de destaque."""
    partes = texto.split('*')
    return ''.join('{' + B + 'c' + destaque + '}' + p + '{' + B + 'c' + base + '}' if i % 2 else p
                   for i, p in enumerate(partes))


def estilo(nome, fonte, tam, cor1, contorno, borda=1, esp=0, sombra=0, alin=5):
    return (f'Style: {nome},{fonte},{tam},{cor1},{cor1},{contorno},{contorno},0,0,0,0,100,100,0,0,'
            f'{borda},{esp},{sombra},{alin},70,70,0,1')


def legenda_ass(caminho, cfg, segmentos, total):
    claro = cfg['modelo'] == 'programa' and cfg.get('fundo', 'branco') == 'branco'
    x, b = 'Montserrat ExtraBold', 'Montserrat Bold'
    estilos = [
        estilo('T1', x, 68, '&H00141414', '&H00FFFFFF', 3, 14),
        estilo('T2', x, 68, '&H00FFFFFF', '&H00F65C8B', 3, 14),
        estilo('Nome', b, 44, '&H00181111', '&H00FFFFFF', alin=7),
        estilo('Frase', x, 88, '&H00181111', '&H00FFFFFF', alin=7),
        estilo('Rodape', b, 32, '&H00755A5F', '&H00FFFFFF', alin=7),
        estilo('Cap', x, 66 if claro else 70, '&H00181111' if claro else '&H00FFFFFF',
               '&H00FFFFFF' if claro else '&H00000000', 1, 0 if claro else 5, 0 if claro else 2),
    ]
    linhas = []

    def ev(a, z, st, txt, x_, y_):
        linhas.append(f'Dialogue: 0,{tempo(a)},{tempo(z)},{st},,0,0,0,,{{{B}pos({x_},{y_})}}{txt}')

    l1, l2 = cfg['titulo']
    if cfg['modelo'] == 'programa' and claro:
        ev(0, total, 'Nome', cfg.get('perfil', '@tiescoscherer'), 200, 166)
        ev(0, total, 'Frase', l1 + B + 'N{' + B + 'c' + ROXO + '}' + l2, 72, 250)
        if cfg.get('rodape'):
            ev(0, total, 'Rodape', cfg['rodape'], 72, 1196)
        y_cap, destaque, base = 1390, ROXO, '&H181111&'
    else:
        ev(0, total, 'T1', l1, 540, 150)
        ev(0, total, 'T2', l2, 540, 252)
        y_cap, destaque, base = (1330 if cfg['modelo'] == 'programa' else 1500), AMARELO, '&HFFFFFF&'

    for a, z, txt in cfg['legendas']:
        off = 0
        for ini, fim in segmentos:
            if ini - 0.05 <= a < fim:
                y = y_cap
                if cfg['modelo'] == 'tela' and plano_em(cfg, a)[2] == 'split':
                    y = 950  # linha entre as duas imagens
                ev(off + a - ini, off + min(z, fim) - ini, 'Cap', cor(txt, destaque, base), 540, cfg.get('y_legenda', y))
                break
            off += fim - ini
        else:
            raise SystemExit(f'legenda fora dos trechos: {a} {txt}')

    cab = ('[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 0\n'
           'ScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, '
           'SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, '
           'Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n')
    cab += '\n'.join(estilos) + '\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
    open(caminho, 'w', encoding='utf-8').write(cab + '\n'.join(linhas) + '\n')


def plano_em(cfg, t):
    for p in cfg['planos']:
        if p[0] - 0.05 <= t < p[1]:
            return p
    return cfg['planos'][-1]


def pedacos(cfg, segmentos):
    """Cruza os trechos mantidos com os planos de camera."""
    saida = []
    for ini, fim in segmentos:
        if cfg['modelo'] == 'programa':
            saida.append((ini, fim, None))
            continue
        for p in cfg['planos']:
            a, z = max(ini, p[0]), min(fim, p[1])
            if z - a > 0.02:
                saida.append((a, z, p))
        coberto = sum(z - a for a, z, _ in saida if ini <= a < fim)
        if abs(coberto - (fim - ini)) > 0.1:
            raise SystemExit(f'os planos nao cobrem o trecho {ini}-{fim}')
    return saida


def filtro_video(i, a, z, plano, cfg):
    corta = f'[s{i}]trim={a}:{z},setpts=PTS-STARTPTS'
    if plano is None:
        return f'{corta},scale=1080:608:flags=lanczos,setsar=1[v{i}];'
    if plano[2] == 'full':
        x, y, w, h = plano[3]
        return f'{corta},crop={w}:{h}:{x}:{y},scale=1080:1592:flags=lanczos,setsar=1[v{i}];'
    (x1, y1, w1, h1), (x2, y2, w2, h2) = plano[3], plano[4]
    return (f'{corta},split[m{i}][g{i}];'
            f'[m{i}]crop={w1}:{h1}:{x1}:{y1},scale=1080:792:force_original_aspect_ratio=increase,crop=1080:792[mm{i}];'
            f'[g{i}]crop={w2}:{h2}:{x2}:{y2},scale=1080:792:force_original_aspect_ratio=increase,crop=1080:792[gg{i}];'
            f'color={VIOLETA}:s=1080x1592:r=30[bg{i}];[bg{i}][mm{i}]overlay=0:0:shortest=1[o{i}];'
            f'[o{i}][gg{i}]overlay=0:800,setsar=1[v{i}];')


def main():
    cfg_path = os.path.abspath(sys.argv[1])
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    pasta = os.path.dirname(cfg_path)
    os.chdir(pasta)
    if cfg['modelo'] not in ('programa', 'tela'):
        raise SystemExit('modelo deve ser "programa" ou "tela"')
    baixar_fontes()
    # fontes ao lado do config: o filtro subtitles do ffmpeg nao aceita caminho com ':' do Windows
    os.makedirs('fonts', exist_ok=True)
    for f in os.listdir(FONTES):
        shutil.copy(os.path.join(FONTES, f), os.path.join('fonts', f))

    segmentos = cfg['trechos']
    dur = sum(z - a for a, z in segmentos)
    total = dur + RESPIRO
    ass = os.path.splitext(os.path.basename(cfg['saida']))[0] + '.ass'
    legenda_ass(ass, cfg, segmentos, total)
    partes = pedacos(cfg, segmentos)
    n = len(partes)

    fc = f'[0:v]split={n}' + ''.join(f'[s{i}]' for i in range(n)) + ';'
    fc += ''.join(filtro_video(i, a, z, p, cfg) for i, (a, z, p) in enumerate(partes))
    fc += ''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[cv0];'
    m = len(segmentos)
    fc += f'[0:a]asplit={m}' + ''.join(f'[r{i}]' for i in range(m)) + ';'
    for i, (a, z) in enumerate(segmentos):
        fc += (f'[r{i}]atrim={a}:{z},asetpts=PTS-STARTPTS,afade=in:d=0.04,'
               f'afade=out:st={z - a - 0.06:.2f}:d=0.06[a{i}];')
    fc += ''.join(f'[a{i}]' for i in range(m)) + f'concat=n={m}:v=0:a=1[ca];'

    claro = cfg['modelo'] == 'programa' and cfg.get('fundo', 'branco') == 'branco'
    fundo = 'white' if claro else VIOLETA
    topo = 560 if cfg['modelo'] == 'programa' else 328
    entradas = ['-i', cfg['video']]
    avatar = None
    if claro:
        avatar = cfg.get('avatar') or os.path.join(SKILL, 'assets', 'avatar-tiesco.png')
        entradas += ['-i', avatar]
    fc += f'[cv0]fade=out:st={dur - 0.6:.2f}:d=0.6:color={fundo}[cv];'
    fc += f'color={fundo}:s=1080x1920:r=30:d={total:.2f}[tela];[tela][cv]overlay=0:{topo}:eof_action=pass[c1];'
    ultimo = 'c1'
    if avatar:
        fc += '[c1][1:v]overlay=72:140[c2];'
        ultimo = 'c2'
    fc += f'[{ultimo}]subtitles={ass}:fontsdir=fonts,format=yuv420p[o];'
    fc += (f'[ca]afade=out:st={dur - 0.8:.2f}:d=0.8,loudnorm=I=-14:TP=-1.5:LRA=11,'
           f'aresample=48000,apad=whole_dur={total:.2f}[au]')

    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *entradas, '-filter_complex', fc,
                    '-map', '[o]', '-map', '[au]', '-t', f'{total:.2f}', '-c:v', 'libx264', '-crf', '18',
                    '-preset', 'slow', '-profile:v', 'high', '-r', '30', '-c:a', 'aac', '-b:a', '192k',
                    '-movflags', '+faststart', cfg['saida']], check=True)
    base = os.path.splitext(cfg['saida'])[0]
    passo = max(total / 6, 1)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', cfg['saida'], '-vf',
                    f'fps=1/{passo:.2f},scale=300:-1,tile=6x1', '-frames:v', '1', base + '-quadros.png'], check=True)
    print(f'ok {cfg["saida"]} {total:.1f}s | confira {base}-quadros.png')


if __name__ == '__main__':
    main()
