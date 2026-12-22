export default {
  id:'wild-1', area:'wild', name:'The Thunder Drum', w:104, h:18, swim:true, rule:'realm', mech:['herd'], has:['strike', 'dash', 'glide'],
  line:'Hit the drum and hold on.',
  map:`
start 4 12
b # 0 13 14 5
glyph 5 9 drum
drum 9 12 a
herd -10 11 9 74 3 a
b # 14 14 40 4
b x 14 13 40 1
b # 54 13 20 5
nest 57 12
drum 66 12 b
herd 40 11 9 74 3 b
b # 74 14 16 4
b x 74 13 16 1
b # 90 13 14 5
exit 100 12
do hit 9 12
do ride 16 11
do ride 32 11
do ride 48 11
go 56 12
do wait 120
do hit 66 12
do ride 66 11
do ride 80 11
go 92 12
go 100 12
`};
