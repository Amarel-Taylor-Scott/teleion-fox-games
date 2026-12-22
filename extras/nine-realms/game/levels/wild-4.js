export default {
  id:'wild-4', area:'wild', name:'Stampede', w:190, h:18, swim:true, rule:'realm', mech:['herd'], has:['strike', 'dash', 'glide'],
  line:'They ran because of the thunder. He ran because of them.',
  map:`
start 4 12
b # 0 13 16 5
nest 6 12
drum 11 12 a
herd -12 11 10 96 3 a
b # 16 14 62 4
b x 16 13 62 1
b # 34 0 2 9
b x 34 9 2 1
bee b 46 8 1 160
b # 58 0 3 9
b x 58 9 3 1
b # 78 13 16 5
nest 82 12
drum 88 12 b
herd 62 11 10 106 3.3 b
b # 94 14 64 4
b x 94 13 64 1
bolt 112 13 14 150 0
bolt 124 13 14 150 80
b # 136 0 3 9
b x 136 9 3 1
b # 158 13 32 5
tail 176 12 wild
do hit 11 12
do ride 18 10
do ride 32 10
do ride 44 10
do ride 56 10
do ride 68 10
go 80 12
do hit 88 12
do ride 96 10
do ride 110 10
do ride 122 10
do ride 134 10
do ride 148 10
go 160 12
go 176 12
`};
