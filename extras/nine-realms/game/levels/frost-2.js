export default {
  id:'frost-2', area:'frost', name:'Against the Wind', w:100, h:18, swim:true, rule:'realm', mech:['cold'], has:['strike', 'dash', 'glide'],
  line:'The wind had walked this way for a thousand years.',
  map:`
start 4 12
b # 0 13 22 5
camp 5 12
b < 14 0 26 13
b # 26 13 14 5
b o 23 11 2 1
nest 42 12
b # 40 13 8 5
camp 44 12
b # 48 13 24 5
b # 50 0 20 6
icicle b 53 6
icicle b 58 6
icicle b 63 6
b i 72 13 10 5
b > 72 0 20 13
b x 80 12 1 1
b # 88 11 12 7
exit 95 10
go 20 12
go 43 12
go 68 12
go 90 10
go 95 10
`};
