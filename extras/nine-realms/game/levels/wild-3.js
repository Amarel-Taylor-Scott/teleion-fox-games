export default {
  id:'wild-3', area:'wild', name:'The Other Way', w:74, h:22, swim:true, rule:'realm', mech:['herd'], has:['strike', 'dash', 'glide'],
  line:'This herd was going home. So was he, only later.',
  map:`
start 4 9
b # 0 10 12 12
drum 8 9 a
herd -10 8 9 60 3 a
b # 12 18 30 4
b x 12 17 30 1
b # 42 10 32 12
nest 46 9
burr b 56 9 5
bolt 65 9 9 180 0
kit 69 9 5
b o 52 7 3 1
b # 41 4 9 1
drum 43 3 b
herd 50 2 9 -56 3 b
b # 14 6 26 1
b x 14 5 26 1
b # 0 4 12 2
exit 4 3
do hit 8 9
do ride 14 8
do ride 28 8
do ride 40 8
go 45 9
go 53 6
go 46 3
do hit 43 3
do ride 38 1
do ride 26 1
do ride 14 1
go 9 3
go 4 3
`};
