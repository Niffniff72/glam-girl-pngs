#!/bin/bash
# Builds the real-tumbler YouTube Short from the prepared clips.
# usage: bash build_final.sh CAPTION_DIR OUT.mp4
set -e
C=$1; OUT=$2; cd "$(dirname "$0")"; T=$(mktemp -d)
seg(){ # in start dur caption out
  if [ -n "$4" ]; then
    ffmpeg -v error -y -ss $2 -t $3 -i $1 -loop 1 -t $3 -i $4 -filter_complex "[1]format=rgba,fade=in:st=0.15:d=0.4:alpha=1[c];[0][c]overlay=0:0,fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 18 -an $5
  else
    ffmpeg -v error -y -ss $2 -t $3 -i $1 -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 18 -an $5
  fi; }
seg clip3-printer.mp4      0   3.6 $C/cap1.png $T/1.mp4
seg clip4-print-pan.mp4    0.2 4.2 $C/cap2.png $T/2.mp4
seg clip2-print-preview.mp4 0.3 4.5 ""         $T/3.mp4
seg clip5a-closeup.mp4     0.2 3.8 $C/cap4.png $T/4.mp4
seg clip5-spinner.mp4      0   5.5 $C/cap5.png $T/5.mp4
ffmpeg -v error -y -loop 1 -t 3.6 -i $C/end.png -vf "scale=1188:2112,zoompan=z='1':x='(iw-ow)/2':y='(ih-oh)/2':d=1:s=1080x1920:fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 18 $T/6.mp4
D=0.35
ffmpeg -v error -y -i $T/1.mp4 -i $T/2.mp4 -i $T/3.mp4 -i $T/4.mp4 -i $T/5.mp4 -i $T/6.mp4 -f lavfi -i anullsrc=r=44100:cl=stereo -filter_complex "
[0][1]xfade=transition=fade:duration=$D:offset=$(echo "3.6-$D"|bc)[a];
[a][2]xfade=transition=slideleft:duration=$D:offset=$(echo "3.6+4.2-2*$D"|bc)[b];
[b][3]xfade=transition=fade:duration=$D:offset=$(echo "3.6+4.2+4.5-3*$D"|bc)[c];
[c][4]xfade=transition=fade:duration=$D:offset=$(echo "3.6+4.2+4.5+3.8-4*$D"|bc)[d];
[d][5]xfade=transition=fadewhite:duration=0.5:offset=$(echo "3.6+4.2+4.5+3.8+5.5-4*$D-0.5"|bc),format=yuv420p[v]" \
 -map "[v]" -map 6:a -shortest -c:v libx264 -preset slow -crf 18 -c:a aac -movflags +faststart $OUT
rm -rf $T
