export default {
  id:'home-1', area:'home', name:'Follow Me', w:72, h:18, swim:true, rule:'realm', mech:['pip'], has:['strike', 'dash', 'glide'],
  line:'Pipkin did everything Rowan did, only a little later.',
  map:`
start 6 12
b # 0 13 72 5
glyph 12 9 pip
plate 19 12 d
door d 30 8 2 5
b # 30 0 2 8
nest 36 12
b # 40 11 6 2
plate 43 10 e
door e 54 8 2 5
b # 54 0 2 8
burr b 59 12 4
exit 67 12
go 19 12 - 9
do wait 60
go 33 12
go 43 10 - 9
do wait 80
go 57 12
go 67 12
`};
