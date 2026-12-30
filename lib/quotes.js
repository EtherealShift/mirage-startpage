(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageQuotes = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /**
   * A local, offline collection of public-domain classical Chinese lines.
   * Each entry keeps the original text, author (when known), dynasty and source.
   */
  const QUOTES = [
    // ---------- 诗词 ----------
    {
      id: "yuerenge",
      kind: "诗词",
      text: "山有木兮木有枝，心悦君兮君不知。",
      dynasty: "先秦",
      author: "佚名",
      source: "越人歌"
    },
    {
      id: "jianjia",
      kind: "诗词",
      text: "蒹葭苍苍，白露为霜。所谓伊人，在水一方。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·秦风·蒹葭"
    },
    {
      id: "guanju",
      kind: "诗词",
      text: "关关雎鸠，在河之洲。窈窕淑女，君子好逑。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·周南·关雎"
    },
    {
      id: "taoyao",
      kind: "诗词",
      text: "桃之夭夭，灼灼其华。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·周南·桃夭"
    },
    {
      id: "changge",
      kind: "诗词",
      text: "百川东到海，何时复西归？少壮不努力，老大徒伤悲。",
      dynasty: "汉",
      author: "佚名",
      source: "长歌行"
    },
    {
      id: "guancanghai",
      kind: "诗词",
      text: "日月之行，若出其中；星汉灿烂，若出其里。",
      dynasty: "东汉",
      author: "曹操",
      source: "观沧海"
    },
    {
      id: "yinjiu",
      kind: "诗词",
      text: "采菊东篱下，悠然见南山。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "饮酒·其五"
    },
    {
      id: "zashi",
      kind: "诗词",
      text: "盛年不重来，一日难再晨。及时当勉励，岁月不待人。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "杂诗十二首·其一"
    },
    {
      id: "lisao",
      kind: "诗词",
      text: "路漫漫其修远兮，吾将上下而求索。",
      dynasty: "战国",
      author: "屈原",
      source: "离骚"
    },
    {
      id: "songdu",
      kind: "诗词",
      text: "海内存知己，天涯若比邻。",
      dynasty: "唐",
      author: "王勃",
      source: "送杜少府之任蜀州"
    },
    {
      id: "dengguanquelou",
      kind: "诗词",
      text: "白日依山尽，黄河入海流。欲穷千里目，更上一层楼。",
      dynasty: "唐",
      author: "王之涣",
      source: "登鹳雀楼"
    },
    {
      id: "wangyue",
      kind: "诗词",
      text: "会当凌绝顶，一览众山小。",
      dynasty: "唐",
      author: "杜甫",
      source: "望岳"
    },
    {
      id: "chunyexiyu",
      kind: "诗词",
      text: "好雨知时节，当春乃发生。随风潜入夜，润物细无声。",
      dynasty: "唐",
      author: "杜甫",
      source: "春夜喜雨"
    },
    {
      id: "chunxiao",
      kind: "诗词",
      text: "春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。",
      dynasty: "唐",
      author: "孟浩然",
      source: "春晓"
    },
    {
      id: "wangyuehuaiyuan",
      kind: "诗词",
      text: "海上生明月，天涯共此时。",
      dynasty: "唐",
      author: "张九龄",
      source: "望月怀远"
    },
    {
      id: "shanjuqiu",
      kind: "诗词",
      text: "空山新雨后，天气晚来秋。明月松间照，清泉石上流。",
      dynasty: "唐",
      author: "王维",
      source: "山居秋暝"
    },
    {
      id: "zhongnanbieye",
      kind: "诗词",
      text: "行到水穷处，坐看云起时。",
      dynasty: "唐",
      author: "王维",
      source: "终南别业"
    },
    {
      id: "jingyesi",
      kind: "诗词",
      text: "床前明月光，疑是地上霜。举头望明月，低头思故乡。",
      dynasty: "唐",
      author: "李白",
      source: "静夜思"
    },
    {
      id: "xinglunan",
      kind: "诗词",
      text: "长风破浪会有时，直挂云帆济沧海。",
      dynasty: "唐",
      author: "李白",
      source: "行路难·其一"
    },
    {
      id: "jiangjinjiu",
      kind: "诗词",
      text: "天生我材必有用，千金散尽还复来。",
      dynasty: "唐",
      author: "李白",
      source: "将进酒"
    },
    {
      id: "caoyuan",
      kind: "诗词",
      text: "离离原上草，一岁一枯荣。野火烧不尽，春风吹又生。",
      dynasty: "唐",
      author: "白居易",
      source: "赋得古原草送别"
    },
    {
      id: "yijiangnan",
      kind: "诗词",
      text: "日出江花红胜火，春来江水绿如蓝。",
      dynasty: "唐",
      author: "白居易",
      source: "忆江南"
    },
    {
      id: "qiucia",
      kind: "诗词",
      text: "自古逢秋悲寂寥，我言秋日胜春朝。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "秋词二首·其一"
    },
    {
      id: "chouletian",
      kind: "诗词",
      text: "沉舟侧畔千帆过，病树前头万木春。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "酬乐天扬州初逢席上见赠"
    },
    {
      id: "wuti",
      kind: "诗词",
      text: "春蚕到死丝方尽，蜡炬成灰泪始干。",
      dynasty: "唐",
      author: "李商隐",
      source: "无题·相见时难别亦难"
    },
    {
      id: "yeyujibei",
      kind: "诗词",
      text: "何当共剪西窗烛，却话巴山夜雨时。",
      dynasty: "唐",
      author: "李商隐",
      source: "夜雨寄北"
    },
    {
      id: "shanxing",
      kind: "诗词",
      text: "停车坐爱枫林晚，霜叶红于二月花。",
      dynasty: "唐",
      author: "杜牧",
      source: "山行"
    },
    {
      id: "jiangnanchun",
      kind: "诗词",
      text: "千里莺啼绿映红，水村山郭酒旗风。",
      dynasty: "唐",
      author: "杜牧",
      source: "江南春"
    },
    {
      id: "fengqiaoyebo",
      kind: "诗词",
      text: "月落乌啼霜满天，江枫渔火对愁眠。姑苏城外寒山寺，夜半钟声到客船。",
      dynasty: "唐",
      author: "张继",
      source: "枫桥夜泊"
    },
    {
      id: "jiangxue",
      kind: "诗词",
      text: "孤舟蓑笠翁，独钓寒江雪。",
      dynasty: "唐",
      author: "柳宗元",
      source: "江雪"
    },
    {
      id: "cibeigushan",
      kind: "诗词",
      text: "海日生残夜，江春入旧年。",
      dynasty: "唐",
      author: "王湾",
      source: "次北固山下"
    },
    {
      id: "poshansi",
      kind: "诗词",
      text: "山光悦鸟性，潭影空人心。",
      dynasty: "唐",
      author: "常建",
      source: "题破山寺后禅院"
    },
    {
      id: "biedongda",
      kind: "诗词",
      text: "莫愁前路无知己，天下谁人不识君。",
      dynasty: "唐",
      author: "高适",
      source: "别董大二首·其一"
    },
    {
      id: "furonglou",
      kind: "诗词",
      text: "洛阳亲友如相问，一片冰心在玉壶。",
      dynasty: "唐",
      author: "王昌龄",
      source: "芙蓉楼送辛渐"
    },
    {
      id: "baixuege",
      kind: "诗词",
      text: "忽如一夜春风来，千树万树梨花开。",
      dynasty: "唐",
      author: "岑参",
      source: "白雪歌送武判官归京"
    },
    {
      id: "chunjianghuayueye",
      kind: "诗词",
      text: "春江潮水连海平，海上明月共潮生。",
      dynasty: "唐",
      author: "张若虚",
      source: "春江花月夜"
    },
    {
      id: "dengyouzhoutai",
      kind: "诗词",
      text: "前不见古人，后不见来者。念天地之悠悠，独怆然而涕下！",
      dynasty: "唐",
      author: "陈子昂",
      source: "登幽州台歌"
    },
    {
      id: "botuanguazhou",
      kind: "诗词",
      text: "春风又绿江南岸，明月何时照我还。",
      dynasty: "宋",
      author: "王安石",
      source: "泊船瓜洲"
    },
    {
      id: "meihua",
      kind: "诗词",
      text: "遥知不是雪，为有暗香来。",
      dynasty: "宋",
      author: "王安石",
      source: "梅花"
    },
    {
      id: "shuidiaogetou",
      kind: "诗词",
      text: "但愿人长久，千里共婵娟。",
      dynasty: "宋",
      author: "苏轼",
      source: "水调歌头·明月几时有"
    },
    {
      id: "dingfengbo",
      kind: "诗词",
      text: "竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。",
      dynasty: "宋",
      author: "苏轼",
      source: "定风波·莫听穿林打叶声"
    },
    {
      id: "tixilinbi",
      kind: "诗词",
      text: "不识庐山真面目，只缘身在此山中。",
      dynasty: "宋",
      author: "苏轼",
      source: "题西林壁"
    },
    {
      id: "huichong",
      kind: "诗词",
      text: "竹外桃花三两枝，春江水暖鸭先知。",
      dynasty: "宋",
      author: "苏轼",
      source: "惠崇春江晚景二首·其一"
    },
    {
      id: "wangjiangnan",
      kind: "诗词",
      text: "且将新火试新茶。诗酒趁年华。",
      dynasty: "宋",
      author: "苏轼",
      source: "望江南·超然台作"
    },
    {
      id: "linjiangxian",
      kind: "诗词",
      text: "人生如逆旅，我亦是行人。",
      dynasty: "宋",
      author: "苏轼",
      source: "临江仙·送钱穆父"
    },
    {
      id: "huanxisha-qingsi",
      kind: "诗词",
      text: "谁道人生无再少？门前流水尚能西！休将白发唱黄鸡。",
      dynasty: "宋",
      author: "苏轼",
      source: "浣溪沙·游蕲水清泉寺"
    },
    {
      id: "yumeiren",
      kind: "诗词",
      text: "问君能有几多愁？恰似一江春水向东流。",
      dynasty: "五代",
      author: "李煜",
      source: "虞美人·春花秋月何时了"
    },
    {
      id: "qiaojiaoxian",
      kind: "诗词",
      text: "两情若是久长时，又岂在朝朝暮暮。",
      dynasty: "宋",
      author: "秦观",
      source: "鹊桥仙·纤云弄巧"
    },
    {
      id: "huanxisha-yanshu",
      kind: "诗词",
      text: "无可奈何花落去，似曾相识燕归来。",
      dynasty: "宋",
      author: "晏殊",
      source: "浣溪沙·一曲新词酒一杯"
    },
    {
      id: "ruximeng",
      kind: "诗词",
      text: "兴尽晚回舟，误入藕花深处。争渡，争渡，惊起一滩鸥鹭。",
      dynasty: "宋",
      author: "李清照",
      source: "如梦令·常记溪亭日暮"
    },
    {
      id: "yijianmei",
      kind: "诗词",
      text: "此情无计可消除，才下眉头，却上心头。",
      dynasty: "宋",
      author: "李清照",
      source: "一剪梅·红藕香残玉簟秋"
    },
    {
      id: "youshanxicun",
      kind: "诗词",
      text: "山重水复疑无路，柳暗花明又一村。",
      dynasty: "宋",
      author: "陆游",
      source: "游山西村"
    },
    {
      id: "busuanzi",
      kind: "诗词",
      text: "零落成泥碾作尘，只有香如故。",
      dynasty: "宋",
      author: "陆游",
      source: "卜算子·咏梅"
    },
    {
      id: "dongyedushu",
      kind: "诗词",
      text: "纸上得来终觉浅，绝知此事要躬行。",
      dynasty: "宋",
      author: "陆游",
      source: "冬夜读书示子聿"
    },
    {
      id: "guanshuyougan",
      kind: "诗词",
      text: "问渠那得清如许？为有源头活水来。",
      dynasty: "宋",
      author: "朱熹",
      source: "观书有感二首·其一"
    },
    {
      id: "xiaochujingci",
      kind: "诗词",
      text: "接天莲叶无穷碧，映日荷花别样红。",
      dynasty: "宋",
      author: "杨万里",
      source: "晓出净慈寺送林子方"
    },
    {
      id: "qingyuan",
      kind: "诗词",
      text: "众里寻他千百度，蓦然回首，那人却在，灯火阑珊处。",
      dynasty: "宋",
      author: "辛弃疾",
      source: "青玉案·元夕"
    },
    {
      id: "xijiangyue",
      kind: "诗词",
      text: "稻花香里说丰年，听取蛙声一片。",
      dynasty: "宋",
      author: "辛弃疾",
      source: "西江月·夜行黄沙道中"
    },
    {
      id: "pusaman",
      kind: "诗词",
      text: "青山遮不住，毕竟东流去。",
      dynasty: "宋",
      author: "辛弃疾",
      source: "菩萨蛮·书江西造口壁"
    },
    {
      id: "guolingdingyang",
      kind: "诗词",
      text: "人生自古谁无死？留取丹心照汗青。",
      dynasty: "宋",
      author: "文天祥",
      source: "过零丁洋"
    },
    {
      id: "youyuanbuzhi",
      kind: "诗词",
      text: "春色满园关不住，一枝红杏出墙来。",
      dynasty: "宋",
      author: "叶绍翁",
      source: "游园不值"
    },
    {
      id: "shanyuanxiaomei",
      kind: "诗词",
      text: "疏影横斜水清浅，暗香浮动月黄昏。",
      dynasty: "宋",
      author: "林逋",
      source: "山园小梅二首·其一"
    },
    {
      id: "mommei",
      kind: "诗词",
      text: "不要人夸好颜色，只留清气满乾坤。",
      dynasty: "元",
      author: "王冕",
      source: "墨梅"
    },
    {
      id: "tianjingsha",
      kind: "诗词",
      text: "枯藤老树昏鸦，小桥流水人家，古道西风瘦马。",
      dynasty: "元",
      author: "马致远",
      source: "天净沙·秋思"
    },
    {
      id: "shihuiyin",
      kind: "诗词",
      text: "粉骨碎身浑不怕，要留清白在人间。",
      dynasty: "明",
      author: "于谦",
      source: "石灰吟"
    },
    {
      id: "zhushi",
      kind: "诗词",
      text: "千磨万击还坚劲，任尔东西南北风。",
      dynasty: "清",
      author: "郑燮",
      source: "竹石"
    },
    {
      id: "jihaizashi",
      kind: "诗词",
      text: "落红不是无情物，化作春泥更护花。",
      dynasty: "清",
      author: "龚自珍",
      source: "己亥杂诗·其五"
    },
    {
      id: "huanxisha-nalan",
      kind: "诗词",
      text: "赌书消得泼茶香，当时只道是寻常。",
      dynasty: "清",
      author: "纳兰性德",
      source: "浣溪沙·谁念西风独自凉"
    },
    {
      id: "mulanhua",
      kind: "诗词",
      text: "人生若只如初见，何事秋风悲画扇。",
      dynasty: "清",
      author: "纳兰性德",
      source: "木兰花·拟古决绝词柬友"
    },

    // ---------- 古文 ----------
    {
      id: "tengwangge",
      kind: "古文",
      text: "落霞与孤鹜齐飞，秋水共长天一色。",
      dynasty: "唐",
      author: "王勃",
      source: "滕王阁序"
    },
    {
      id: "yueyanglou",
      kind: "古文",
      text: "先天下之忧而忧，后天下之乐而乐。",
      dynasty: "宋",
      author: "范仲淹",
      source: "岳阳楼记"
    },
    {
      id: "zuiwengting",
      kind: "古文",
      text: "醉翁之意不在酒，在乎山水之间也。",
      dynasty: "宋",
      author: "欧阳修",
      source: "醉翁亭记"
    },
    {
      id: "loushiming",
      kind: "古文",
      text: "山不在高，有仙则名。水不在深，有龙则灵。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "陋室铭"
    },
    {
      id: "ailianshuo",
      kind: "古文",
      text: "出淤泥而不染，濯清涟而不妖。",
      dynasty: "宋",
      author: "周敦颐",
      source: "爱莲说"
    },
    {
      id: "guiqulai",
      kind: "古文",
      text: "悟已往之不谏，知来者之可追。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "归去来兮辞"
    },
    {
      id: "lantingji",
      kind: "古文",
      text: "仰观宇宙之大，俯察品类之盛。",
      dynasty: "东晋",
      author: "王羲之",
      source: "兰亭集序"
    },
    {
      id: "chibifu",
      kind: "古文",
      text: "寄蜉蝣于天地，渺沧海之一粟。",
      dynasty: "宋",
      author: "苏轼",
      source: "赤壁赋"
    },
    {
      id: "chibifu-qingfeng",
      kind: "古文",
      text: "惟江上之清风，与山间之明月，耳得之而为声，目遇之而成色。",
      dynasty: "宋",
      author: "苏轼",
      source: "赤壁赋"
    },
    {
      id: "xiaoyaoyou",
      kind: "古文",
      text: "鹏之徙于南冥也，水击三千里，抟扶摇而上者九万里。",
      dynasty: "战国",
      author: "庄子",
      source: "逍遥游"
    },
    {
      id: "quanjxue",
      kind: "古文",
      text: "不积跬步，无以至千里；不积小流，无以成江海。",
      dynasty: "战国",
      author: "荀子",
      source: "劝学"
    },
    {
      id: "quanjxue-qie",
      kind: "古文",
      text: "锲而舍之，朽木不折；锲而不舍，金石可镂。",
      dynasty: "战国",
      author: "荀子",
      source: "劝学"
    },
    {
      id: "yuzhuyuan",
      kind: "古文",
      text: "风烟俱净，天山共色。从流飘荡，任意东西。",
      dynasty: "南朝梁",
      author: "吴均",
      source: "与朱元思书"
    },
    {
      id: "daxiezhongshu",
      kind: "古文",
      text: "山川之美，古来共谈。高峰入云，清流见底。",
      dynasty: "南朝梁",
      author: "陶弘景",
      source: "答谢中书书"
    },
    {
      id: "taohuayuanxu",
      kind: "古文",
      text: "夫天地者，万物之逆旅也；光阴者，百代之过客也。",
      dynasty: "唐",
      author: "李白",
      source: "春夜宴从弟桃花园序"
    },
    {
      id: "huxinting",
      kind: "古文",
      text: "雾凇沆砀，天与云与山与水，上下一白。",
      dynasty: "明",
      author: "张岱",
      source: "湖心亭看雪"
    },
    {
      id: "shishuo",
      kind: "古文",
      text: "闻道有先后，术业有专攻，如是而已。",
      dynasty: "唐",
      author: "韩愈",
      source: "师说"
    },
    {
      id: "sanxia",
      kind: "古文",
      text: "两岸连山，略无阙处。重岩叠嶂，隐天蔽日。",
      dynasty: "北魏",
      author: "郦道元",
      source: "三峡"
    },
    {
      id: "chengtiansi",
      kind: "古文",
      text: "庭下如积水空明，水中藻、荇交横，盖竹柏影也。",
      dynasty: "宋",
      author: "苏轼",
      source: "记承天寺夜游"
    },

    // ---------- 格言 ----------
    {
      id: "lunyu-xueer",
      kind: "格言",
      text: "学而时习之，不亦说乎？有朋自远方来，不亦乐乎？",
      dynasty: "先秦",
      author: "",
      source: "论语·学而"
    },
    {
      id: "lunyu-weizheng",
      kind: "格言",
      text: "温故而知新，可以为师矣。",
      dynasty: "先秦",
      author: "",
      source: "论语·为政"
    },
    {
      id: "lunyu-shuer",
      kind: "格言",
      text: "三人行，必有我师焉。择其善者而从之，其不善者而改之。",
      dynasty: "先秦",
      author: "",
      source: "论语·述而"
    },
    {
      id: "lunyu-yongye",
      kind: "格言",
      text: "知之者不如好之者，好之者不如乐之者。",
      dynasty: "先秦",
      author: "",
      source: "论语·雍也"
    },
    {
      id: "lunyu-zihan",
      kind: "格言",
      text: "岁寒，然后知松柏之后凋也。",
      dynasty: "先秦",
      author: "",
      source: "论语·子罕"
    },
    {
      id: "lunyu-zihan2",
      kind: "格言",
      text: "知者不惑，仁者不忧，勇者不惧。",
      dynasty: "先秦",
      author: "",
      source: "论语·子罕"
    },
    {
      id: "lunyu-zilu",
      kind: "格言",
      text: "君子和而不同，小人同而不和。",
      dynasty: "先秦",
      author: "",
      source: "论语·子路"
    },
    {
      id: "lunyu-weilinggong",
      kind: "格言",
      text: "己所不欲，勿施于人。",
      dynasty: "先秦",
      author: "",
      source: "论语·卫灵公"
    },
    {
      id: "lunyu-weilinggong2",
      kind: "格言",
      text: "工欲善其事，必先利其器。",
      dynasty: "先秦",
      author: "",
      source: "论语·卫灵公"
    },
    {
      id: "laozi-8",
      kind: "格言",
      text: "上善若水。水善利万物而不争。",
      dynasty: "先秦",
      author: "老子",
      source: "道德经·第八章"
    },
    {
      id: "laozi-33",
      kind: "格言",
      text: "知人者智，自知者明。胜人者有力，自胜者强。",
      dynasty: "先秦",
      author: "老子",
      source: "道德经·第三十三章"
    },
    {
      id: "laozi-58",
      kind: "格言",
      text: "祸兮福之所倚，福兮祸之所伏。",
      dynasty: "先秦",
      author: "老子",
      source: "道德经·第五十八章"
    },
    {
      id: "laozi-64",
      kind: "格言",
      text: "合抱之木，生于毫末；九层之台，起于累土；千里之行，始于足下。",
      dynasty: "先秦",
      author: "老子",
      source: "道德经·第六十四章"
    },
    {
      id: "mengzi-gaozi",
      kind: "格言",
      text: "生于忧患，而死于安乐也。",
      dynasty: "战国",
      author: "孟子",
      source: "孟子·告子下"
    },
    {
      id: "mengzi-jinxin",
      kind: "格言",
      text: "穷则独善其身，达则兼善天下。",
      dynasty: "战国",
      author: "孟子",
      source: "孟子·尽心上"
    },
    {
      id: "zhouyi-qian",
      kind: "格言",
      text: "天行健，君子以自强不息。",
      dynasty: "先秦",
      author: "",
      source: "周易·乾卦"
    },
    {
      id: "zhouyi-kun",
      kind: "格言",
      text: "地势坤，君子以厚德载物。",
      dynasty: "先秦",
      author: "",
      source: "周易·坤卦"
    },
    {
      id: "liji-xueji",
      kind: "格言",
      text: "学然后知不足，教然后知困。",
      dynasty: "先秦",
      author: "",
      source: "礼记·学记"
    },
    {
      id: "liji-xueji2",
      kind: "格言",
      text: "独学而无友，则孤陋而寡闻。",
      dynasty: "先秦",
      author: "",
      source: "礼记·学记"
    },
    {
      id: "zhongyong-bus",
      kind: "格言",
      text: "博学之，审问之，慎思之，明辨之，笃行之。",
      dynasty: "先秦",
      author: "",
      source: "礼记·中庸"
    },
    {
      id: "zhongyong-yu",
      kind: "格言",
      text: "凡事豫则立，不豫则废。",
      dynasty: "先秦",
      author: "",
      source: "礼记·中庸"
    },
    {
      id: "daxue",
      kind: "格言",
      text: "苟日新，日日新，又日新。",
      dynasty: "先秦",
      author: "",
      source: "礼记·大学"
    },
    {
      id: "zhugeliang",
      kind: "格言",
      text: "非淡泊无以明志，非宁静无以致远。",
      dynasty: "三国",
      author: "诸葛亮",
      source: "诫子书"
    },
    {
      id: "hanyu-jinxuejie",
      kind: "格言",
      text: "业精于勤，荒于嬉；行成于思，毁于随。",
      dynasty: "唐",
      author: "韩愈",
      source: "进学解"
    },
    {
      id: "sushi-chaocuo",
      kind: "格言",
      text: "古之立大事者，不惟有超世之才，亦必有坚忍不拔之志。",
      dynasty: "宋",
      author: "苏轼",
      source: "晁错论"
    },
    {
      id: "caoxueqin",
      kind: "格言",
      text: "世事洞明皆学问，人情练达即文章。",
      dynasty: "清",
      author: "曹雪芹",
      source: "红楼梦·第五回"
    },
    {
      id: "liangqichao",
      kind: "格言",
      text: "少年智则国智，少年富则国富，少年强则国强。",
      dynasty: "清",
      author: "梁启超",
      source: "少年中国说"
    },

    // ---------- v0.7 新增诗词 · 62 条 ----------
    {
      id: "shijing-mugua",
      kind: "诗词",
      text: "投我以木瓜，报之以琼琚。匪报也，永以为好也。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·卫风·木瓜"
    },

    {
      id: "shijing-fengyu",
      kind: "诗词",
      text: "风雨如晦，鸡鸣不已。既见君子，云胡不喜。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·郑风·风雨"
    },

    {
      id: "shijing-heming",
      kind: "诗词",
      text: "它山之石，可以攻玉。",
      dynasty: "先秦",
      author: "佚名",
      source: "诗经·小雅·鹤鸣"
    },

    {
      id: "jiangnan-yuefu",
      kind: "诗词",
      text: "江南可采莲，莲叶何田田。鱼戏莲叶间。",
      dynasty: "汉",
      author: "佚名",
      source: "江南"
    },

    {
      id: "tiaotiao-qianniuxing",
      kind: "诗词",
      text: "河汉清且浅，相去复几许。盈盈一水间，脉脉不得语。",
      dynasty: "汉",
      author: "佚名",
      source: "古诗十九首·迢迢牵牛星"
    },

    {
      id: "chilege",
      kind: "诗词",
      text: "敕勒川，阴山下。天似穹庐，笼盖四野。天苍苍，野茫茫，风吹草低见牛羊。",
      dynasty: "北朝",
      author: "佚名",
      source: "敕勒歌"
    },

    {
      id: "guiyuantianju",
      kind: "诗词",
      text: "暧暧远人村，依依墟里烟。狗吠深巷中，鸡鸣桑树颠。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "归园田居·其一"
    },

    {
      id: "dengchilou",
      kind: "诗词",
      text: "池塘生春草，园柳变鸣禽。",
      dynasty: "南朝宋",
      author: "谢灵运",
      source: "登池上楼"
    },

    {
      id: "tengwangge-shi",
      kind: "诗词",
      text: "闲云潭影日悠悠，物换星移几度秋。",
      dynasty: "唐",
      author: "王勃",
      source: "滕王阁诗"
    },

    {
      id: "luzhai",
      kind: "诗词",
      text: "空山不见人，但闻人语响。返景入深林，复照青苔上。",
      dynasty: "唐",
      author: "王维",
      source: "鹿柴"
    },

    {
      id: "zhuliguan",
      kind: "诗词",
      text: "独坐幽篁里，弹琴复长啸。深林人不知，明月来相照。",
      dynasty: "唐",
      author: "王维",
      source: "竹里馆"
    },

    {
      id: "weichengqu",
      kind: "诗词",
      text: "渭城朝雨浥轻尘，客舍青青柳色新。劝君更尽一杯酒，西出阳关无故人。",
      dynasty: "唐",
      author: "王维",
      source: "送元二使安西"
    },

    {
      id: "chongyang",
      kind: "诗词",
      text: "独在异乡为异客，每逢佳节倍思亲。遥知兄弟登高处，遍插茱萸少一人。",
      dynasty: "唐",
      author: "王维",
      source: "九月九日忆山东兄弟"
    },

    {
      id: "xiangsi",
      kind: "诗词",
      text: "红豆生南国，春来发几枝。愿君多采撷，此物最相思。",
      dynasty: "唐",
      author: "王维",
      source: "相思"
    },

    {
      id: "zashi-wangwei",
      kind: "诗词",
      text: "君自故乡来，应知故乡事。来日绮窗前，寒梅著花未？",
      dynasty: "唐",
      author: "王维",
      source: "杂诗三首·其二"
    },

    {
      id: "zaofabaidicheng",
      kind: "诗词",
      text: "朝辞白帝彩云间，千里江陵一日还。两岸猿声啼不住，轻舟已过万重山。",
      dynasty: "唐",
      author: "李白",
      source: "早发白帝城"
    },

    {
      id: "wangtianmenshan",
      kind: "诗词",
      text: "天门中断楚江开，碧水东流至此回。两岸青山相对出，孤帆一片日边来。",
      dynasty: "唐",
      author: "李白",
      source: "望天门山"
    },

    {
      id: "huanghelou-song",
      kind: "诗词",
      text: "故人西辞黄鹤楼，烟花三月下扬州。孤帆远影碧空尽，唯见长江天际流。",
      dynasty: "唐",
      author: "李白",
      source: "黄鹤楼送孟浩然之广陵"
    },

    {
      id: "zengwanglun",
      kind: "诗词",
      text: "李白乘舟将欲行，忽闻岸上踏歌声。桃花潭水深千尺，不及汪伦送我情。",
      dynasty: "唐",
      author: "李白",
      source: "赠汪伦"
    },

    {
      id: "emeishanyue",
      kind: "诗词",
      text: "峨眉山月半轮秋，影入平羌江水流。夜发清溪向三峡，思君不见下渝州。",
      dynasty: "唐",
      author: "李白",
      source: "峨眉山月歌"
    },

    {
      id: "dujingmen",
      kind: "诗词",
      text: "渡远荆门外，来从楚国游。山随平野尽，江入大荒流。",
      dynasty: "唐",
      author: "李白",
      source: "渡荆门送别"
    },

    {
      id: "duzuojingtingshan",
      kind: "诗词",
      text: "众鸟高飞尽，孤云独去闲。相看两不厌，只有敬亭山。",
      dynasty: "唐",
      author: "李白",
      source: "独坐敬亭山"
    },

    {
      id: "yuexiaduzhuo",
      kind: "诗词",
      text: "花间一壶酒，独酌无相亲。举杯邀明月，对影成三人。",
      dynasty: "唐",
      author: "李白",
      source: "月下独酌·其一"
    },

    {
      id: "chunyeluocheng",
      kind: "诗词",
      text: "谁家玉笛暗飞声，散入春风满洛城。此夜曲中闻折柳，何人不起故园情。",
      dynasty: "唐",
      author: "李白",
      source: "春夜洛城闻笛"
    },

    {
      id: "jueju-dufu",
      kind: "诗词",
      text: "两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，门泊东吴万里船。",
      dynasty: "唐",
      author: "杜甫",
      source: "绝句四首·其三"
    },

    {
      id: "chunwang",
      kind: "诗词",
      text: "国破山河在，城春草木深。感时花溅泪，恨别鸟惊心。烽火连三月，家书抵万金。白头搔更短，浑欲不胜簪。",
      dynasty: "唐",
      author: "杜甫",
      source: "春望"
    },

    {
      id: "denggao",
      kind: "诗词",
      text: "无边落木萧萧下，不尽长江滚滚来。",
      dynasty: "唐",
      author: "杜甫",
      source: "登高"
    },

    {
      id: "maowu",
      kind: "诗词",
      text: "安得广厦千万间，大庇天下寒士俱欢颜！",
      dynasty: "唐",
      author: "杜甫",
      source: "茅屋为秋风所破歌"
    },

    {
      id: "jiangnan-liguinian",
      kind: "诗词",
      text: "正是江南好风景，落花时节又逢君。",
      dynasty: "唐",
      author: "杜甫",
      source: "江南逢李龟年"
    },

    {
      id: "zenghuaqing",
      kind: "诗词",
      text: "此曲只应天上有，人间能得几回闻。",
      dynasty: "唐",
      author: "杜甫",
      source: "赠花卿"
    },

    {
      id: "yueyeshe-di",
      kind: "诗词",
      text: "露从今夜白，月是故乡明。",
      dynasty: "唐",
      author: "杜甫",
      source: "月夜忆舍弟"
    },

    {
      id: "lvyeshuhuai",
      kind: "诗词",
      text: "星垂平野阔，月涌大江流。",
      dynasty: "唐",
      author: "杜甫",
      source: "旅夜书怀"
    },

    {
      id: "chusai",
      kind: "诗词",
      text: "秦时明月汉时关，万里长征人未还。但使龙城飞将在，不教胡马度阴山。",
      dynasty: "唐",
      author: "王昌龄",
      source: "出塞二首·其一"
    },

    {
      id: "conghunxing",
      kind: "诗词",
      text: "黄沙百战穿金甲，不破楼兰终不还。",
      dynasty: "唐",
      author: "王昌龄",
      source: "从军行七首·其四"
    },

    {
      id: "liangzhouci",
      kind: "诗词",
      text: "黄河远上白云间，一片孤城万仞山。羌笛何须怨杨柳，春风不度玉门关。",
      dynasty: "唐",
      author: "王之涣",
      source: "凉州词二首·其一"
    },

    {
      id: "sujiandejiang",
      kind: "诗词",
      text: "移舟泊烟渚，日暮客愁新。野旷天低树，江清月近人。",
      dynasty: "唐",
      author: "孟浩然",
      source: "宿建德江"
    },

    {
      id: "guogurenzhuang",
      kind: "诗词",
      text: "故人具鸡黍，邀我至田家。绿树村边合，青山郭外斜。",
      dynasty: "唐",
      author: "孟浩然",
      source: "过故人庄"
    },

    {
      id: "fengrujing-shi",
      kind: "诗词",
      text: "故园东望路漫漫，双袖龙钟泪不干。马上相逢无纸笔，凭君传语报平安。",
      dynasty: "唐",
      author: "岑参",
      source: "逢入京使"
    },

    {
      id: "liangzhou-wanghan",
      kind: "诗词",
      text: "葡萄美酒夜光杯，欲饮琵琶马上催。醉卧沙场君莫笑，古来征战几人回？",
      dynasty: "唐",
      author: "王翰",
      source: "凉州词二首·其一"
    },

    {
      id: "huixiang-oushu",
      kind: "诗词",
      text: "少小离家老大回，乡音无改鬓毛衰。儿童相见不相识，笑问客从何处来。",
      dynasty: "唐",
      author: "贺知章",
      source: "回乡偶书二首·其一"
    },

    {
      id: "yongliu",
      kind: "诗词",
      text: "碧玉妆成一树高，万条垂下绿丝绦。不知细叶谁裁出，二月春风似剪刀。",
      dynasty: "唐",
      author: "贺知章",
      source: "咏柳"
    },

    {
      id: "wuti-zuoye",
      kind: "诗词",
      text: "身无彩凤双飞翼，心有灵犀一点通。",
      dynasty: "唐",
      author: "李商隐",
      source: "无题·昨夜星辰昨夜风"
    },

    {
      id: "jinse",
      kind: "诗词",
      text: "沧海月明珠有泪，蓝田日暖玉生烟。此情可待成追忆，只是当时已惘然。",
      dynasty: "唐",
      author: "李商隐",
      source: "锦瑟"
    },

    {
      id: "leyouyuan",
      kind: "诗词",
      text: "向晚意不适，驱车登古原。夕阳无限好，只是近黄昏。",
      dynasty: "唐",
      author: "李商隐",
      source: "乐游原"
    },

    {
      id: "qingming",
      kind: "诗词",
      text: "清明时节雨纷纷，路上行人欲断魂。借问酒家何处有？牧童遥指杏花村。",
      dynasty: "唐",
      author: "杜牧",
      source: "清明"
    },

    {
      id: "qiuxi",
      kind: "诗词",
      text: "银烛秋光冷画屏，轻罗小扇扑流萤。天阶夜色凉如水，卧看牵牛织女星。",
      dynasty: "唐",
      author: "杜牧",
      source: "秋夕"
    },

    {
      id: "boqinhuai",
      kind: "诗词",
      text: "烟笼寒水月笼沙，夜泊秦淮近酒家。商女不知亡国恨，隔江犹唱后庭花。",
      dynasty: "唐",
      author: "杜牧",
      source: "泊秦淮"
    },

    {
      id: "langtaosha",
      kind: "诗词",
      text: "九曲黄河万里沙，浪淘风簸自天涯。如今直上银河去，同到牵牛织女家。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "浪淘沙九首·其一"
    },

    {
      id: "wuyixiang",
      kind: "诗词",
      text: "朱雀桥边野草花，乌衣巷口夕阳斜。旧时王谢堂前燕，飞入寻常百姓家。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "乌衣巷"
    },

    {
      id: "wangdongting",
      kind: "诗词",
      text: "湖光秋月两相和，潭面无风镜未磨。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "望洞庭"
    },

    {
      id: "zhuzhici",
      kind: "诗词",
      text: "东边日出西边雨，道是无晴却有晴。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "竹枝词二首·其一"
    },

    {
      id: "qiantanghu",
      kind: "诗词",
      text: "几处早莺争暖树，谁家新燕啄春泥。乱花渐欲迷人眼，浅草才能没马蹄。",
      dynasty: "唐",
      author: "白居易",
      source: "钱塘湖春行"
    },

    {
      id: "dalinshi",
      kind: "诗词",
      text: "人间四月芳菲尽，山寺桃花始盛开。长恨春归无觅处，不知转入此中来。",
      dynasty: "唐",
      author: "白居易",
      source: "大林寺桃花"
    },

    {
      id: "mujiangyin",
      kind: "诗词",
      text: "一道残阳铺水中，半江瑟瑟半江红。可怜九月初三夜，露似真珠月似弓。",
      dynasty: "唐",
      author: "白居易",
      source: "暮江吟"
    },

    {
      id: "pipaxing",
      kind: "诗词",
      text: "同是天涯沦落人，相逢何必曾相识！",
      dynasty: "唐",
      author: "白居易",
      source: "琵琶行"
    },

    {
      id: "changhenge",
      kind: "诗词",
      text: "在天愿作比翼鸟，在地愿为连理枝。",
      dynasty: "唐",
      author: "白居易",
      source: "长恨歌"
    },

    {
      id: "yuweng",
      kind: "诗词",
      text: "烟销日出不见人，欸乃一声山水绿。",
      dynasty: "唐",
      author: "柳宗元",
      source: "渔翁"
    },

    {
      id: "huanghelou-cui",
      kind: "诗词",
      text: "昔人已乘黄鹤去，此地空余黄鹤楼。黄鹤一去不复返，白云千载空悠悠。",
      dynasty: "唐",
      author: "崔颢",
      source: "黄鹤楼"
    },

    {
      id: "yanmentaishou",
      kind: "诗词",
      text: "黑云压城城欲摧，甲光向日金鳞开。",
      dynasty: "唐",
      author: "李贺",
      source: "雁门太守行"
    },

    {
      id: "chuzhouxijian",
      kind: "诗词",
      text: "独怜幽草涧边生，上有黄鹂深树鸣。春潮带雨晚来急，野渡无人舟自横。",
      dynasty: "唐",
      author: "韦应物",
      source: "滁州西涧"
    },

    {
      id: "fengxueshanshan",
      kind: "诗词",
      text: "日暮苍山远，天寒白屋贫。柴门闻犬吠，风雪夜归人。",
      dynasty: "唐",
      author: "刘长卿",
      source: "逢雪宿芙蓉山主人"
    },

    {
      id: "xiangjianhuan",
      kind: "诗词",
      text: "剪不断，理还乱，是离愁。别是一般滋味在心头。",
      dynasty: "五代",
      author: "李煜",
      source: "相见欢·无言独上西楼"
    },

    // ---------- v0.7 新增古文 · 11 条 ----------
    {
      id: "taohuayuanji",
      kind: "古文",
      text: "土地平旷，屋舍俨然，有良田、美池、桑竹之属。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "桃花源记"
    },

    {
      id: "tengwangge-shu",
      kind: "古文",
      text: "老当益壮，宁移白首之心？穷且益坚，不坠青云之志。",
      dynasty: "唐",
      author: "王勃",
      source: "滕王阁序"
    },

    {
      id: "yueyanglou-2",
      kind: "古文",
      text: "不以物喜，不以己悲。",
      dynasty: "宋",
      author: "范仲淹",
      source: "岳阳楼记"
    },

    {
      id: "loushiming-2",
      kind: "古文",
      text: "苔痕上阶绿，草色入帘青。谈笑有鸿儒，往来无白丁。",
      dynasty: "唐",
      author: "刘禹锡",
      source: "陋室铭"
    },

    {
      id: "xiaoshitan",
      kind: "古文",
      text: "潭中鱼可百许头，皆若空游无所依。",
      dynasty: "唐",
      author: "柳宗元",
      source: "小石潭记"
    },

    {
      id: "chibifu-yiwei",
      kind: "古文",
      text: "纵一苇之所如，凌万顷之茫然。",
      dynasty: "宋",
      author: "苏轼",
      source: "赤壁赋"
    },

    {
      id: "guiqulai-2",
      kind: "古文",
      text: "云无心以出岫，鸟倦飞而知还。",
      dynasty: "东晋",
      author: "陶渊明",
      source: "归去来兮辞"
    },

    {
      id: "lanting-2",
      kind: "古文",
      text: "此地有崇山峻岭，茂林修竹；又有清流激湍，映带左右。",
      dynasty: "东晋",
      author: "王羲之",
      source: "兰亭集序"
    },

    {
      id: "sanxia-2",
      kind: "古文",
      text: "春冬之时，则素湍绿潭，回清倒影。",
      dynasty: "北魏",
      author: "郦道元",
      source: "三峡"
    },

    {
      id: "huxinting-2",
      kind: "古文",
      text: "湖上影子，惟长堤一痕、湖心亭一点、与余舟一芥、舟中人两三粒而已。",
      dynasty: "明",
      author: "张岱",
      source: "湖心亭看雪"
    },

    {
      id: "mashuo",
      kind: "古文",
      text: "世有伯乐，然后有千里马。千里马常有，而伯乐不常有。",
      dynasty: "唐",
      author: "韩愈",
      source: "马说"
    },

    // ---------- v0.7 新增格言 · 12 条 ----------
    {
      id: "lunyu-xueer2",
      kind: "格言",
      text: "不患人之不己知，患不知人也。",
      dynasty: "先秦",
      author: "",
      source: "论语·学而"
    },

    {
      id: "lunyu-weizheng2",
      kind: "格言",
      text: "学而不思则罔，思而不学则殆。",
      dynasty: "先秦",
      author: "",
      source: "论语·为政"
    },

    {
      id: "lunyu-liren",
      kind: "格言",
      text: "见贤思齐焉，见不贤而内自省也。",
      dynasty: "先秦",
      author: "",
      source: "论语·里仁"
    },

    {
      id: "lunyu-taibo",
      kind: "格言",
      text: "士不可以不弘毅，任重而道远。",
      dynasty: "先秦",
      author: "",
      source: "论语·泰伯"
    },

    {
      id: "lunyu-zihan3",
      kind: "格言",
      text: "逝者如斯夫，不舍昼夜。",
      dynasty: "先秦",
      author: "",
      source: "论语·子罕"
    },

    {
      id: "lunyu-yanyuan",
      kind: "格言",
      text: "君子成人之美，不成人之恶。",
      dynasty: "先秦",
      author: "",
      source: "论语·颜渊"
    },

    {
      id: "laozi-63",
      kind: "格言",
      text: "天下难事，必作于易；天下大事，必作于细。",
      dynasty: "先秦",
      author: "老子",
      source: "道德经·第六十三章"
    },

    {
      id: "mengzi-lilou",
      kind: "格言",
      text: "爱人者，人恒爱之；敬人者，人恒敬之。",
      dynasty: "战国",
      author: "孟子",
      source: "孟子·离娄下"
    },

    {
      id: "mengzi-jinxin2",
      kind: "格言",
      text: "仰不愧于天，俯不怍于人。",
      dynasty: "战国",
      author: "孟子",
      source: "孟子·尽心上"
    },

    {
      id: "liji-xueji3",
      kind: "格言",
      text: "玉不琢，不成器；人不学，不知道。",
      dynasty: "先秦",
      author: "",
      source: "礼记·学记"
    },

    {
      id: "zhongyong-renyi",
      kind: "格言",
      text: "人一能之，己百之；人十能之，己千之。",
      dynasty: "先秦",
      author: "",
      source: "礼记·中庸"
    },

    {
      id: "zhouyi-xici",
      kind: "格言",
      text: "二人同心，其利断金；同心之言，其臭如兰。",
      dynasty: "先秦",
      author: "",
      source: "周易·系辞上"
    }
  ];

  const QUOTE_KINDS = Object.freeze(["诗词", "古文", "格言"]);

  return { QUOTES, QUOTE_KINDS };
});
