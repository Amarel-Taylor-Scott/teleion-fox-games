export default {
  id:'cave-4', area:'cave', name:'The Great Lamp', w:44, h:46, swim:true, rule:'realm', mech:['beam'], has:['strike', 'dash', 'glide'],
  line:'Every mirror was wrong by one turn. Somebody had done that with care.',
  cave:true,
  map:`
start 6 40
b # 0 0 44 2
b # 0 2 2 44
b # 42 2 2 44
b # 2 41 40 5
sun 38 2 0 1
mirror 38 38 1
mirror 6 38 0
mirror 6 27 1
mirror 32 27 1
mirror 32 15 0
nest 10 40
spit b 40 40 -1 130
b # 18 36 3 1
b o 8 25 3 1
b # 2 14 12 2
bee b 20 21 5 260
tail 5 13 cave
do hit 38 38
do hit 6 38
do hit 6 27
go 11 26
do hit 32 27
do hit 32 15
go 11 13
go 5 13
`};
