export default {
  id:'home-4', area:'home', name:'All the Way Home', w:116, h:20, swim:true, rule:'realm', mech:['pip'], has:['strike', 'dash', 'glide'],
  line:'Rowan went first. That is what fathers are for.',
  map:`
start 6 12
b # 0 13 22 7
plate 15 12 d
door d 26 6 2 7
b # 26 0 2 6
b # 25 13 15 7
nest 32 12
b # 40 10 6 10
plate 42 9 e
crumb b 48 9 3
b # 53 9 12 11
door e 57 4 2 5
b # 57 0 2 4
nest 62 8
b # 65 12 25 8
plate 70 11 g
plate 77 11 g
door g 86 7 2 5
b # 86 0 2 7
b # 90 12 26 8
tail 108 11 home
go 15 12 - 9
do wait 80
go 31 12
go 42 9 - 9
do wait 90
go 61 8
go 70 11 - 9
do wait 95
go 77 11 - 9
do wait 3
go 91 11
go 108 11
`};
