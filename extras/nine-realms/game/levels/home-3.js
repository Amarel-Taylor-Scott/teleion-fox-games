export default {
  id:'home-3', area:'home', name:'Hide and Seek', w:80, h:24, swim:true, rule:'realm', mech:['pip'], has:['strike', 'dash', 'glide'],
  line:'Pipkin always hides in the same place. You must not say so.',
  map:`
start 6 18
b # 0 19 80 5
plate 14 18 d
door d 26 14 2 5
b # 26 0 2 14
nest 30 18
b o 34 16 4 1
b o 40 13 4 1
plate 41 12 e
kit 36 9 8
b o 35 10 3 1
b # 46 0 2 14
door e 46 14 2 5
nest 50 18
plate 55 18 f
b o 59 16 3 1
b # 63 12 17 7
door f 66 7 2 5
b # 66 0 2 7
exit 75 11
go 14 18 - 9
do wait 70
go 29 18
go 35 15
go 41 12 - 9
do wait 95
go 49 18
go 55 18 - 9
do wait 95
go 64 11
go 69 11
go 75 11
`};
