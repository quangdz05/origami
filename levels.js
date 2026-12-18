(() => {
  'use strict';
  const diamond = () => [[0,-200],[200,0],[0,200],[-200,0]];
  const square = () => [[-200,-200],[200,-200],[200,200],[-200,200]];
  const step = (a,b,hint) => ({a,b,hint});
  const both = s => s + '<g transform="scale(-1 1)">' + s + '</g>';
  const ink = '#382E40';
  const shape = (d,fill=ink) => '<path fill="'+fill+'" d="'+d+'"/>';
  const line = (d,w=4,c=ink) => '<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const oval = (x,y,r,h,c) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>';
  function eyes(x,y,r){
    return [-x,x].map(cx=>oval(cx,y,r,r*1.19,ink)+oval(cx-r*.28,y-r*.4,r*.34,r*.34,'#fff')+oval(cx+r*.33,y+r*.37,r*.15,r*.15,'#fff')).join('');
  }
  const cheeks = (x,y,w) => both(oval(x,y,w,w*.52,'#ff8192'));
  const smile = (y,nose=ink) => '<g transform="translate(0 '+y+')">'+
    line('M0 2V7 C0 16 13 17 16 9 M0 7 C0 16 -13 17 -16 9',3.7)+
    shape('M-8 -2 Q-10 -7 0 -7 Q10 -7 8 -2 L3 4 Q0 7 -3 4Z',nose)+'</g>';
  window.levels = [
    {
      name:'Mèo con', color:'#FFB16F', back:'#FF9862', start:diamond(),
      steps:[
        step([0,200],[0,-200],'Gấp đỉnh dưới lên trùng với đỉnh trên.'),
        step([0,-200],[0,-20],'Gấp đỉnh trên xuống để tạo trán mèo.'),
        step([-200,0],[-60,-140],'Gấp góc trái chếch lên làm tai trái.'),
        step([200,0],[60,-140],'Gấp góc phải lên cho hai tai cân nhau.')
      ],
      face:both(shape('M68 -121 L104 -83 L68 -94Z','#FFCAD0')+
        shape('M13 -110 L28 -110 L19 -88Z','#D96136')+
        line('M69 -52 L99 -58 M67 -44 L91 -41',3))+
        shape('M-9 -110 H9 L0 -81Z','#D96136')+
        cheeks(54,-50,11)+eyes(40,-67,8.8)+smile(-51)
    },
    {
      name:'Cún đốm', color:'#FFDA97', back:'#D99058', start:diamond(),
      steps:[
        step([0,-200],[0,200],'Gấp đỉnh trên xuống thành tam giác.'),
        step([0,200],[0,60],'Gấp mũi nhọn lên để tạo cằm.'),
        step([-200,0],[-80,120],'Gấp góc trái xuống làm tai cụp.'),
        step([200,0],[80,120],'Gấp tai phải xuống bằng tai trái.')
      ],
      face:shape('M-69 31 L-47 14 L-20 24 L-15 52 L-35 76 L-61 67Z','#BC7149')+
        cheeks(62,74,12)+eyes(43,49,10)+
        shape('M-12 95 H12 V108 A12 12 0 0 1 -12 108Z','#F46E80')+
        line('M0 104V113',2,'#C34C67')+oval(0,85,34,22,'#FFF1D4')+
        both(line('M0 83V91 Q9 102 20 91',4))+
        shape('M-15 76 Q-17 69 0 69 Q17 69 15 76 Q0 99 -15 76Z')+oval(-6,74,4,2,'white')
    },
    {
      name:'Chim cánh cụt', color:'#8DB8EB', back:'#5385C9', start:diamond(),
      steps:[
        step([0,-200],[0,-48],'Gấp đỉnh trên xuống để tạo đầu.'),
        step([0,200],[0,52],'Gấp đỉnh dưới lên cho đáy phẳng.'),
        step([-200,0],[-32,0],'Gấp góc trái vào làm cánh.'),
        step([200,0],[32,0],'Gấp góc phải vào làm cánh còn lại.')
      ],
      face:shape('M0 -63 L-35 -90 L-74 -81 L-92 -39 L-73 5 L-52 32 L-71 96 L-45 122 H45 L71 96 L52 32 L73 5 L92 -39 L74 -81 L35 -90Z','#F5FAFF')+
        cheeks(61,-9,14)+eyes(43,-35,10)+shape('M0 -23 L25 -6 L0 13 L-25 -6Z','#FFB336')+
        shape('M-25 -6 H25 L0 13Z','#F28440')+
        both(shape('M4 48 L37 34 V69 L4 55Z','#F76964'))+oval(0,52,10,10,'#E84E59')
    },
    {
      name:'Cáo đỏ', color:'#FF8957', back:'#E85F40', start:square(),
      steps:[
        step([-200,200],[0,0],'Gấp góc dưới bên trái vào tâm.'),
        step([200,200],[0,0],'Gấp góc dưới bên phải vào tâm.'),
        step([0,200],[0,10],'Gấp đầu nhọn lên để tạo mõm.'),
        step([-200,-200],[-25,-25],'Gấp góc trên trái vào trong.'),
        step([200,-200],[25,-25],'Gấp góc trên phải vào trong.')
      ],
      face:both(shape('M197 -25 L60 4 L0 102 L0 104 L94 104 L197 1Z','#FFF0D3')+
        shape('M40 -147 L144 -57 L60 -19Z','#913D36')+
        shape('M58 -113 L119 -65 L71 -44Z','#FFA48F')+
        line('M46 17 Q65 -4 85 10',9))+
        cheeks(86,36,17)+shape('M-25 81 Q-28 73 -15 73 H15 Q28 73 25 81 L6 104 Q0 110 -6 104Z')+oval(-10,81,6,3,'#fff')
    },
    {
      name:'Thỏ ngọc', color:'#F7B8D6', back:'#F193C0', start:diamond(),
      steps:[
        step([0,200],[0,-200],'Gấp đôi tờ giấy từ dưới lên.'),
        step([0,-200],[0,0],'Đưa đỉnh trên về giữa cạnh đáy.'),
        step([-200,0],[-50,-150],'Dựng tai dài bên trái lên.'),
        step([200,0],[50,-150],'Dựng tai dài bên phải lên.'),
        step([0,0],[0,-30],'Gấp mép dưới lên một chút làm cằm.')
      ],
      face:both(shape('M58 -130 L101 -83 L58 -95Z','#FFF0F4'))+
        cheeks(55,-53,10)+eyes(35,-67,8)+oval(0,-48,23,14,'#FFF3F5')+smile(-54,'#B85170')
    },
    {
      name:'Gấu trúc', color:'#D5EBE5', back:'#84C6B9', start:square(),
      steps:[
        step([-200,-200],[-66,-66],'Gấp góc trên trái vào làm tai.'),
        step([200,-200],[66,-66],'Gấp góc trên phải vào làm tai.'),
        step([-200,200],[-72,72],'Gấp góc dưới bên trái vào trong.'),
        step([200,200],[72,72],'Gấp góc dưới bên phải vào trong.'),
        step([0,-200],[0,-74],'Gấp mép trên xuống để tạo trán.'),
        step([0,200],[0,94],'Gấp mép dưới lên để hoàn thành cằm.')
      ],
      face:both(shape('M-198 -66 L-128 -136 H-69 L-90 -89 L-162 -46Z')+
        shape('M-132 6 L-101 -50 L-61 -58 L-34 -18 L-52 22 L-109 43Z'))+
        both(oval(78,-7,17,19,'#FFF'))+eyes(78,-7,13)+cheeks(120,54,22)+
        '<g transform="translate(0 50) scale(1.9)">'+smile(0)+'</g>'
    }
  ];
  const top = (y,h='Gấp mép trên xuống.') => step([0,-200],[0,2*y+200],h);
  const bottom = (y,h='Gấp mép dưới lên.') => step([0,200],[0,2*y-200],h);
  const sides = x => [
    step([-200,0],[200-2*x,0],'Gấp cạnh trái vào trong.'),
    step([200,0],[2*x-200,0],'Gấp cạnh phải vào cho cân.')
  ];
  const corners = (y,d) => [-1,1].map(x => step([x*200,y*200],[x*(200-d),y*(200-d)],
    'Gấp góc '+(y<0?'trên':'dưới')+' bên '+(x<0?'trái':'phải')+' vào trong.'));
  const upper = d => corners(-1,d), lower = d => corners(1,d);
  const happy = (x,y,r) => cheeks(x*1.32,y+r*1.55,r*1.22)+eyes(x,y,r)+
    line('M'+(-r*1.5)+' '+(y+r)+' q'+(1.5*r)+' '+(2*r)+' '+3*r+' 0',r*.45);
  const heart = shape('M0 35 L-33 4 C-63 -28 -17 -56 0 -26 C17 -56 63 -28 33 4Z','#EC5072');
  const sparkle = (x,y) => '<g transform="translate('+x+' '+y+')">'+shape('M0 -17 L4 -4 L15 0 L4 4 L0 17 L-4 4 L-15 0 L-4 -4Z','#FFF9DC')+'</g>';
  const recipe = (name,color,back,start,steps,face) => ({name,color,back,start,steps,face});
  window.levels.push(
    recipe('Dưa hấu','#FF9F98','#FF6C75',diamond(),[bottom(0,'Gấp đỉnh dưới lên trùng với đỉnh trên.')],
      shape('M-200 0 L-167 -33 H167 L200 0Z','#4BAB79')+
      shape('M-177 -23 L-165 -35 H165 L177 -23Z','#FFF4C5')+
      both(oval(25,-128,5,9,ink)+oval(101,-60,5,9,ink))+oval(0,-152,5,9,ink)+happy(46,-88,11)),
    recipe('Thư tình','#FFD2E4','#F7A7C8',square(),[top(0,'Gấp cạnh trên xuống trùng với cạnh dưới.')],
      both(line('M0 80 L197 197',5,'#CB638D'))+shape('M-200 0 H200 L0 134Z','#FFE4EC')+
      '<g transform="translate(0 102)">'+heart+'</g>'+both(sparkle(132,91))),
    recipe('Nhà nhỏ','#FFDC94','#EC775F',square(),upper(200),
      shape('M-60 200 V72 Q0 10 60 72 V200Z','#AB644F')+oval(32,128,9,9,'#FFE288')+
      both(shape('M91 46 H166 V121 H91Z','#FCFFF6')+shape('M98 53 H159 V114 H98Z','#8DCFE6')+
        line('M129 53 V114 M98 83 H159',6,'white'))+oval(0,-73,42,42,'#FFF3DB')+oval(0,-73,33,33,'#8DCFE6')),
    recipe('Thuyền giấy','#8ED8EB','#457DBD',diamond(),[top(0,'Gấp đỉnh trên xuống đỉnh dưới.'),bottom(112,'Gấp góc dưới lên để tạo đáy thuyền.')],
      both(oval(110,31,20,20,'#FFEAB3')+oval(110,31,13,13,'#4C81AA'))+happy(43,48,11)),
    recipe('Viên kẹo','#BC9DFA','#8E71D1',diamond(),[top(-92,'Gấp góc trên xuống.'),bottom(92,'Gấp góc dưới lên.')],
      both(shape('M102 -88 L193 0 L102 88 L81 0Z','#FFDA95')+line('M92 0 L134 -23 M92 0 L134 23',6,'#E99669')+sparkle(48,-56))+happy(40,-6,10)),
    recipe('Cá vàng','#FFBE58','#FF875B',diamond(),[top(-110,'Gấp góc trên để tạo vây lưng.'),bottom(110,'Gấp góc dưới để tạo vây bụng.'),step([-200,0],[32,0],'Gấp góc trái vào làm đuôi cá.')],
      shape('M-82 -101 L-5 0 L-82 101Z','#FF714F')+shape('M33 -109 H60 L30 109 H3Z','#FFF2C5')+
      oval(108,-16,19,22,ink)+oval(101,-23,7,7,'white')+oval(102,20,19,10,'#FF7387')+line('M133 9 Q143 21 153 9',5)),
    recipe('Núi tuyết','#75BBD5','#5899C9',square(),[bottom(88,'Gấp cạnh dưới lên làm chân núi.'),...upper(200)],
      shape('M0 -199 L119 -80 L66 -97 L25 -61 L-19 -98 L-72 -62 L-121 -79Z','#F0FBFF')+happy(54,-9,13)+both(sparkle(132,23))),
    recipe('Quả sồi','#EFA96F','#B87350',square(),[...lower(200),top(-48,'Gấp mép trên xuống làm mũ quả sồi.')],
      shape('M-200 -48 H200 V0 L-200 0Z','#985C46')+both(line('M65 -33 L84 -13 M110 -33 L129 -13',6,'#F2B27E'))+happy(55,49,13)),
    recipe('Rô-bốt','#80DBD6','#55B4BC',square(),[...sides(159),top(-117),bottom(117)],
      shape('M-132 -74 H132 V66 H-132Z','#314560')+both(oval(68,-8,23,30,'#84F7EB')+oval(65,-16,8,8,'white')+
        line('M86 90 H117',9,'#FFDD7A'))+line('M-22 9 Q0 35 22 9',7,'#84F7EB')),
    recipe('Cú đêm','#B8A0DE','#7756AA',square(),[...lower(200),...sides(130),top(-94,'Gấp mép trên xuống tạo trán cú.')],
      both(oval(59,-8,57,61,'#FFF3D6')+sparkle(103,-69)+line('M16 92 L32 105 L48 92',7,'#674592'))+
      eyes(53,-5,25)+shape('M0 19 L25 38 L0 68 L-25 38Z','#FFAF3D')),
    recipe('Heo hồng','#FFB8CB','#F087AC',square(),[...upper(164),...lower(152),top(-117)],
      both(shape('M52 -109 H114 L184 -39 L118 -9Z','#D35788'))+eyes(82,4,16)+cheeks(116,47,22)+
      oval(0,77,76,55,'#FF7696')+both(oval(29,77,12,19,'#AD425C'))),
    recipe('Gấu nâu','#DCA275','#BA7955',square(),[...upper(144),...lower(164),...sides(139)],
      both(shape('M55 -194 L132 -117 L62 -98Z','#8E5943'))+eyes(64,-40,17)+cheeks(97,3,20)+
      oval(0,55,74,62,'#FFE2AF')+'<g transform="translate(0 38) scale(2.4)">'+smile(0)+'</g>'),
    recipe('Ếch xanh','#8DDCB0','#54BD95',square(),[...upper(157),...lower(145),...sides(142),bottom(96)],
      both(oval(68,-89,58,60,'#FFF8D5')+oval(14,-6,4,6,ink))+eyes(66,-85,22)+cheeks(101,13,20)+
      line('M-77 22 Q0 85 77 22',7)+shape('M14 50 Q42 106 57 35Z','#FF879C')),
    recipe('Hổ vằn','#FFBB55','#F58A36',square(),[...upper(200),...lower(200),...sides(119),bottom(97)],
      both(shape('M116 -51 L73 -35 L116 -21Z M116 -10 L82 3 L116 17Z M25 -166 L56 -136 L28 -72Z')+
        oval(21,43,31,27,'#FFF2CF'))+shape('M0 -197 L-17 -173 L0 -87 L17 -173Z')+
      eyes(52,-16,12)+cheeks(75,15,12)+'<g transform="translate(0 34) scale(1.55)">'+smile(0)+'</g>')
  );
  window.levels.sort((a,b)=>a.steps.length-b.steps.length);
})();
