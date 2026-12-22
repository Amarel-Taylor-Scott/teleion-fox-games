export default {
  id:'marsh-4', area:'marsh', name:'The Lantern Run', w:150, h:20, swim:true, rule:'realm', mech:['flies'], has:['strike', 'dash', 'glide', 'call'],
  line:'The fireflies knew the way home, and they were late.',
  flyRun:[9, 1.75, 9],
  map:`
start 3 12
b # 0 13 12 7
swarm 7 10
moss 14 12 4 1
moss 21 11 4 1
moss 28 12 4 1
moss 35 10 4 1
moss 42 9 4 1
moss 49 11 4 1
b # 56 12 8 8
nest 59 11
moss 67 11 4 1
moss 74 9 4 1
bee b 79 6 1 160
moss 82 8 3 1
moss 88 10 3 1
moss 94 12 3 1
moss 100 10 3 1
b # 106 10 8 10
nest 109 9
moss 117 9 3 1
moss 123 8 3 1
moss 129 9 3 1
b # 135 10 15 10
tail 145 9 marsh
do call 20
go 15 11
go 22 10
go 29 11
go 36 9
go 43 8
go 50 10
go 58 11
go 68 10
go 75 8
go 83 7
go 89 9
go 95 11
go 101 9
go 108 9
go 118 8
go 124 7
go 130 8
go 137 9
go 145 9
`};
