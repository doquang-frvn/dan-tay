/* ============================================================
   KHO TỪ VỰNG TIẾNG ANH CHO TRẺ (dùng chung cho Kiếm Ánh Sáng, Vượt Chướng Ngại)
   Mỗi dòng: [từ tiếng Anh, nghĩa tiếng Việt]. Chia theo chủ đề quen thuộc với bé.
   TUVUNG.all          : toàn bộ từ (không trùng)
   TUVUNG.short(a,b)   : từ chỉ gồm chữ cái, dài từ a đến b chữ (Vượt Chướng Ngại ghép chữ)
   TUVUNG.topics       : danh sách chủ đề {id, name, words}
   ============================================================ */
(function(){
"use strict";
const T=[
["animals","Con vật",[
["cat","con mèo"],["dog","con chó"],["fish","con cá"],["bird","con chim"],["duck","con vịt"],
["pig","con lợn"],["cow","con bò"],["bee","con ong"],["frog","con ếch"],["ant","con kiến"],
["hen","con gà mái"],["chick","gà con"],["horse","con ngựa"],["sheep","con cừu"],["goat","con dê"],
["rabbit","con thỏ"],["mouse","con chuột"],["bear","con gấu"],["lion","con sư tử"],["tiger","con hổ"],
["monkey","con khỉ"],["elephant","con voi"],["zebra","con ngựa vằn"],["giraffe","con hươu cao cổ"],["snake","con rắn"],
["owl","con cú mèo"],["fox","con cáo"],["wolf","con chó sói"],["deer","con nai"],["panda","con gấu trúc"],
["koala","con gấu túi"],["crab","con cua"],["shark","con cá mập"],["whale","con cá voi"],["dolphin","con cá heo"],
["turtle","con rùa"],["snail","con ốc sên"],["spider","con nhện"],["butterfly","con bướm"],["camel","con lạc đà"],
["penguin","chim cánh cụt"],["parrot","con vẹt"],["kangaroo","con chuột túi"],["crocodile","con cá sấu"],["octopus","con bạch tuộc"],
["buffalo","con trâu"],["puppy","chó con"],["kitten","mèo con"],["worm","con sâu"],["fly","con ruồi"]]],
["colors","Màu sắc",[
["red","màu đỏ"],["blue","màu xanh dương"],["green","màu xanh lá"],["yellow","màu vàng"],["pink","màu hồng"],
["black","màu đen"],["white","màu trắng"],["orange","màu cam"],["purple","màu tím"],["brown","màu nâu"],["gray","màu xám"]]],
["numbers","Con số",[
["one","số một"],["two","số hai"],["three","số ba"],["four","số bốn"],["five","số năm"],
["six","số sáu"],["seven","số bảy"],["eight","số tám"],["nine","số chín"],["ten","số mười"],
["eleven","số mười một"],["twelve","số mười hai"],["thirteen","số mười ba"],["fourteen","số mười bốn"],["fifteen","số mười lăm"],
["sixteen","số mười sáu"],["seventeen","số mười bảy"],["eighteen","số mười tám"],["nineteen","số mười chín"],["twenty","số hai mươi"],
["hundred","một trăm"],["zero","số không"]]],
["body","Cơ thể",[
["head","cái đầu"],["eye","con mắt"],["ear","cái tai"],["nose","cái mũi"],["mouth","cái miệng"],
["hand","bàn tay"],["arm","cánh tay"],["leg","cái chân"],["foot","bàn chân"],["hair","mái tóc"],
["face","khuôn mặt"],["tooth","cái răng"],["finger","ngón tay"],["knee","đầu gối"],["toe","ngón chân"],
["neck","cái cổ"],["back","cái lưng"],["tummy","cái bụng"]]],
["family","Gia đình",[
["mom","mẹ"],["dad","bố"],["baby","em bé"],["sister","chị gái, em gái"],["brother","anh trai, em trai"],
["grandma","bà"],["grandpa","ông"],["family","gia đình"],["friend","người bạn"],["teacher","thầy cô giáo"],
["boy","bạn trai"],["girl","bạn gái"]]],
["food","Đồ ăn",[
["rice","cơm"],["bread","bánh mì"],["milk","sữa"],["egg","quả trứng"],["cake","bánh ngọt"],
["water","nước"],["juice","nước ép"],["soup","món canh"],["meat","thịt"],["candy","kẹo"],
["cheese","phô mai"],["tea","trà"],["jam","mứt"],["honey","mật ong"],["pizza","bánh pi-da"],
["noodles","mì sợi"],["cookie","bánh quy"],["chicken","thịt gà"],["ice cream","kem"],["salt","muối"],["sugar","đường"]]],
["fruits","Hoa quả",[
["apple","quả táo"],["banana","quả chuối"],["mango","quả xoài"],["grape","quả nho"],["lemon","quả chanh"],
["melon","quả dưa"],["watermelon","quả dưa hấu"],["pear","quả lê"],["peach","quả đào"],["cherry","quả anh đào"],
["strawberry","quả dâu tây"],["coconut","quả dừa"],["pineapple","quả dứa"],["papaya","quả đu đủ"],["plum","quả mận"],["kiwi","quả ki-wi"]]],
["veggies","Rau củ",[
["carrot","củ cà rốt"],["corn","bắp ngô"],["potato","củ khoai tây"],["tomato","quả cà chua"],["onion","củ hành"],
["bean","hạt đậu"],["pea","hạt đậu Hà Lan"],["cabbage","bắp cải"],["pumpkin","quả bí ngô"],["mushroom","cây nấm"]]],
["school","Trường học",[
["pen","cái bút"],["pencil","bút chì"],["book","quyển sách"],["bag","cái cặp"],["ruler","cái thước kẻ"],
["eraser","cục tẩy"],["desk","bàn học"],["school","trường học"],["class","lớp học"],["paper","tờ giấy"],
["crayon","bút sáp màu"],["glue","keo dán"],["map","bản đồ"],["board","cái bảng"],["notebook","quyển vở"]]],
["home","Trong nhà",[
["house","ngôi nhà"],["door","cái cửa"],["window","cửa sổ"],["bed","cái giường"],["chair","cái ghế"],
["table","cái bàn"],["lamp","cái đèn"],["sofa","ghế sô-pha"],["cup","cái cốc"],["bowl","cái bát"],
["spoon","cái thìa"],["fork","cái dĩa"],["plate","cái đĩa"],["clock","đồng hồ"],["phone","điện thoại"],
["key","chìa khóa"],["box","cái hộp"],["room","căn phòng"],["kitchen","nhà bếp"],["fan","cái quạt"],
["mirror","cái gương"],["pillow","cái gối"],["towel","khăn tắm"],["soap","xà phòng"],["brush","bàn chải"],
["blanket","cái chăn"],["bottle","cái chai"],["basket","cái giỏ"]]],
["clothes","Quần áo",[
["hat","cái mũ"],["shoe","chiếc giày"],["shirt","cái áo"],["dress","cái váy"],["sock","chiếc tất"],
["coat","áo khoác"],["pants","cái quần dài"],["shorts","quần đùi"],["skirt","chân váy"],["cap","mũ lưỡi trai"],
["scarf","khăn quàng"],["glove","găng tay"],["boot","chiếc ủng"],["belt","thắt lưng"],["glasses","cái kính"]]],
["toys","Đồ chơi",[
["ball","quả bóng"],["doll","búp bê"],["kite","cái diều"],["robot","người máy"],["teddy","gấu bông"],
["block","khối xếp hình"],["puzzle","tranh ghép hình"],["drum","cái trống"],["balloon","bóng bay"],["toy","đồ chơi"],
["game","trò chơi"],["slide","cầu trượt"],["swing","xích đu"]]],
["transport","Xe cộ",[
["car","ô tô"],["bus","xe buýt"],["bike","xe đạp"],["boat","con thuyền"],["ship","tàu thủy"],
["plane","máy bay"],["train","tàu hỏa"],["truck","xe tải"],["taxi","xe tắc-xi"],["motorbike","xe máy"],
["rocket","tên lửa"],["helicopter","máy bay trực thăng"]]],
["nature","Thiên nhiên",[
["sun","mặt trời"],["moon","mặt trăng"],["star","ngôi sao"],["sky","bầu trời"],["cloud","đám mây"],
["rain","cơn mưa"],["snow","tuyết"],["wind","cơn gió"],["tree","cái cây"],["flower","bông hoa"],
["leaf","chiếc lá"],["grass","bãi cỏ"],["sea","biển"],["river","dòng sông"],["lake","cái hồ"],
["hill","ngọn đồi"],["rock","hòn đá"],["sand","cát"],["fire","ngọn lửa"],["rainbow","cầu vồng"],
["forest","khu rừng"],["island","hòn đảo"],["mountain","ngọn núi"],["stone","viên sỏi"]]],
["weather","Thời tiết",[
["hot","nóng"],["cold","lạnh"],["warm","ấm áp"],["cool","mát mẻ"],["sunny","trời nắng"],
["rainy","trời mưa"],["windy","trời có gió"],["cloudy","trời nhiều mây"]]],
["actions","Hành động",[
["run","chạy"],["jump","nhảy"],["eat","ăn"],["sleep","ngủ"],["sit","ngồi"],
["clap","vỗ tay"],["swim","bơi"],["read","đọc"],["walk","đi bộ"],["sing","hát"],
["dance","nhảy múa"],["draw","vẽ"],["write","viết"],["play","chơi"],["cook","nấu ăn"],
["drink","uống"],["wash","rửa"],["kick","đá"],["throw","ném"],["catch","bắt"],
["climb","leo trèo"],["ride","đạp xe, cưỡi"],["open","mở"],["close","đóng"],["push","đẩy"],
["pull","kéo"],["look","nhìn"],["listen","lắng nghe"],["smile","mỉm cười"],["laugh","cười lớn"],
["cry","khóc"],["stand","đứng"],["stop","dừng lại"],["go","đi"],["come","đến đây"],
["give","đưa cho"],["take","cầm lấy"],["help","giúp đỡ"],["hug","ôm"],["wave","vẫy tay"],
["count","đếm"],["think","suy nghĩ"],["hop","nhảy lò cò"],["sit down","ngồi xuống"],["stand up","đứng lên"],
["turn","xoay"],["touch","chạm"],["shake","lắc"],["kiss","hôn"],["fly away","bay đi"]]],
["describe","Tính chất",[
["big","to"],["small","nhỏ"],["tall","cao"],["short","ngắn, thấp"],["long","dài"],
["fast","nhanh"],["slow","chậm"],["happy","vui vẻ"],["sad","buồn"],["angry","tức giận"],
["hungry","đói bụng"],["tired","mệt"],["new","mới"],["old","cũ, già"],["clean","sạch"],
["dirty","bẩn"],["good","tốt"],["bad","tệ"],["funny","buồn cười"],["kind","tốt bụng"],
["brave","dũng cảm"],["strong","khỏe"],["soft","mềm"],["hard","cứng"],["wet","ướt"],
["dry","khô"],["full","no, đầy"],["empty","trống rỗng"],["loud","ồn ào"],["quiet","yên lặng"],
["beautiful","xinh đẹp"],["cute","dễ thương"],["heavy","nặng"],["light","nhẹ"],["sleepy","buồn ngủ"],["scared","sợ hãi"]]],
["shapes","Hình khối",[
["circle","hình tròn"],["square","hình vuông"],["triangle","hình tam giác"],["heart","hình trái tim"],["oval","hình bầu dục"],
["rectangle","hình chữ nhật"],["diamond","hình thoi"],["cube","khối lập phương"],["line","đường thẳng"],["dot","dấu chấm"]]],
["places","Nơi chốn",[
["park","công viên"],["zoo","sở thú"],["shop","cửa hàng"],["market","chợ"],["beach","bãi biển"],
["farm","nông trại"],["city","thành phố"],["hospital","bệnh viện"],["library","thư viện"],["pool","bể bơi"],
["road","con đường"],["bridge","cây cầu"],["home","nhà"],["garden","khu vườn"],["street","đường phố"]]],
["jobs","Nghề nghiệp",[
["doctor","bác sĩ"],["nurse","y tá"],["farmer","nông dân"],["chef","đầu bếp"],["police","cảnh sát"],
["pilot","phi công"],["singer","ca sĩ"],["driver","tài xế"],["firefighter","lính cứu hỏa"],["dentist","nha sĩ"],
["artist","họa sĩ"],["builder","thợ xây"]]],
["time","Thời gian",[
["day","ban ngày"],["night","ban đêm"],["morning","buổi sáng"],["today","hôm nay"],["week","tuần"],
["Monday","thứ Hai"],["Sunday","Chủ nhật"],["birthday","sinh nhật"],["now","bây giờ"],["later","lát nữa"]]],
["talk","Lời chào",[
["hello","xin chào"],["bye","tạm biệt"],["yes","vâng, có"],["no","không"],["please","làm ơn"],
["thank you","cảm ơn"],["sorry","xin lỗi"],["love","yêu thương"],["good night","chúc ngủ ngon"],["well done","giỏi lắm"]]]
];
const seen=new Set(),all=[],topics=[];
for(const [id,name,list] of T){
  const words=[];
  for(const w of list){const k=w[0].toLowerCase();if(seen.has(k))continue;seen.add(k);all.push(w);words.push(w);}
  topics.push({id,name,words});
}
window.TUVUNG={all,topics,short(a,b){return all.filter(w=>/^[a-z]+$/.test(w[0])&&w[0].length>=a&&w[0].length<=b);}};
})();
