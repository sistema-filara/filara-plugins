#!/bin/bash
# Story "post novo no blog" (formato A, aprovado em 10/12/2026).
# Pasta de trabalho com: npm i playwright-core; CHR = chrome.exe do ms-playwright (chromium-1247).
# 1) node cap.cjs x <pasta>   -> full.png (página inteira, 1080 de largura) + top.png; mostra posições (px CSS) das imagens
#    Trocar a URL do post em cap.cjs.
# 2) Editar as 3 frases em cards.cjs e rodar: node cards.cjs -> card1..3.png
# 3) ffmpeg -i top.png -vf crop=1080:190:0:0 header.png
# 4) Ajustar Y1 e Y2 (px do vídeo = (posição CSS da imagem + metade da altura - 384) * 2.5) e rodar este script.
Y1=${Y1:-2105}; Y2=${Y2:-6545}
E="(1-cos(PI*X))/2"
Y="if(lt(t,3.5),0,if(lt(t,5),$Y1*$(echo $E|sed 's/X/((t-3.5)\/1.5)/g'),if(lt(t,9),$Y1,if(lt(t,10.5),$Y1+($Y2-$Y1)*$(echo $E|sed 's/X/((t-9)\/1.5)/g'),$Y2))))"
S(){ echo "if(lt(t-$1,0.35),(0.35-(t-$1))/0.35*140,0)"; }
ffmpeg -v error -y -loop 1 -framerate 30 -t 13.5 -i full.png -i header.png -loop 1 -i card1.png -loop 1 -i card2.png -loop 1 -i card3.png -filter_complex "
[0]crop=1080:1920:0:'$Y'[bg];[bg][1]overlay=0:0[h];
[h][2]overlay=0:'$(S 0.4)':enable='between(t,0.4,3.6)'[a];
[a][3]overlay=0:'$(S 5.0)':enable='between(t,5.0,9.0)'[b];
[b][4]overlay=0:'$(S 10.6)':enable='between(t,10.6,13.5)',format=yuv420p[v]" -map "[v]" -t 13.5 -r 30 -c:v libx264 -crf 19 -preset medium -movflags +faststart ${OUT:-story.mp4}
