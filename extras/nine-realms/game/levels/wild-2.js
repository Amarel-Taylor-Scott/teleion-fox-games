export default {
  id:'wild-2', area:'wild', name:'Count to Three', w:94, h:18, swim:true, rule:'realm', mech:['herd'], has:['strike', 'dash', 'glide'],
  line:'First the light. Then the noise. Do not stand there in between.',
  map:`
start 4 12
b # 0 13 94 5
bolt 14 12 12 200 0
bolt 20 12 12 200 70
bolt 26 12 12 200 140
nest 31 12
b . 34 13 6 5
bolt 44 12 12 170 0
bolt 47 12 12 170 40
bolt 50 12 12 170 80
burr b 54 12 5
nest 61 12
b . 64 13 14 5
b o 68 11 3 1
bolt 69 10 10 180 60
b o 74 10 3 1
bolt 84 12 12 160 0
exit 90 12
go 31 12
go 41 12
go 61 12
go 80 12
go 90 12
`};
