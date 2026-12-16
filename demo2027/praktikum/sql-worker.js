self.window=self;
importScripts("vendor/sql-wasm.js","data.js");
const ready=initSqlJs({locateFile:f=>"vendor/"+f});
const rowValues=(db,sql)=>db.exec(sql)[0]?.values||[];
const cols=(db,t)=>rowValues(db,"PRAGMA table_info("+t+")");
const fk=(db,t)=>rowValues(db,"PRAGMA foreign_key_list("+t+")");
const same=(a,b)=>{const norm=r=>JSON.stringify(r.map(x=>typeof x==="number"?Math.round(x*1e6)/1e6:x));return a.length===b.length&&a.map(norm).sort().join("|")===b.map(norm).sort().join("|")};
const safe=(fn)=>{try{return fn()}catch{return false}};
self.onmessage=async({data})=>{
try{
  const SQL=await ready;const db=new SQL.Database();db.run("PRAGMA foreign_keys=ON;");
  if(data.kind==="db"){
    db.run("CREATE TABLE Products(Id INTEGER PRIMARY KEY, Name TEXT NOT NULL); INSERT INTO Products VALUES(1,'Стул'),(2,'Стол');");
    let error="";try{db.exec(data.code)}catch(e){error=e.message}
    const cc=cols(db,"Customers"),oc=cols(db,"Orders"),ic=cols(db,"OrderItems");
    const has=(c,n,p)=>c.some(x=>x[1].toLowerCase()===n.toLowerCase()&&p(x));
    const links=(t,from,to)=>fk(db,t).some(x=>x[2].toLowerCase()===to.toLowerCase()&&x[3].toLowerCase()===from.toLowerCase()&&x[4].toLowerCase()==="id");
    const cust=has(cc,"Id",x=>x[5]>0&&x[2].toUpperCase()==="INTEGER")&&has(cc,"Name",x=>x[3]===1);
    const orders=has(oc,"Id",x=>x[5]>0)&&has(oc,"CustomerId",x=>x[3]===1)&&links("Orders","CustomerId","Customers");
    const items=has(ic,"OrderId",x=>x[5]>0)&&has(ic,"ProductId",x=>x[5]>0)&&has(ic,"Quantity",x=>x[3]===1)&&links("OrderItems","OrderId","Orders")&&links("OrderItems","ProductId","Products");
    let rejectsNegative=false;
    if(items&&orders&&cust){try{db.run("SAVEPOINT verify_qty");db.run("INSERT INTO Customers VALUES(999,'Тест'); INSERT INTO Orders VALUES(999,999);");try{db.run("INSERT INTO OrderItems VALUES(999,1,-1)")}catch{rejectsNegative=true}db.run("ROLLBACK TO verify_qty; RELEASE verify_qty")}catch{try{db.run("ROLLBACK TO verify_qty; RELEASE verify_qty")}catch{}}}
    const imported=safe(()=>same(rowValues(db,"SELECT Id,Name FROM Customers"),[[1,"ООО Линия"],[2,"ИП Орлова"]])&&same(rowValues(db,"SELECT Id,CustomerId FROM Orders"),[[101,1],[102,2]])&&same(rowValues(db,"SELECT OrderId,ProductId,Quantity FROM OrderItems"),[[101,1,3],[102,1,2],[102,2,1]]));
    const checks=[{ok:!!cust,label:"Customers: Id (INTEGER PK), Name NOT NULL"},{ok:!!orders,label:"Orders: PK и обязательный FK на Customers"},{ok:!!(items&&rejectsNegative),label:"OrderItems: составной PK, два FK, Quantity > 0"},{ok:!!imported,label:"Импортированы заказчики, заказы и позиции"}];
    const tables=rowValues(db,"SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
    db.close();self.postMessage({ok:true,error,checks,score:checks.filter(c=>c.ok).length*3,tables});
  }else{
    db.run(window.DATASET.schema);
    const expected=data.query===1?window.DATASET.q1:window.DATASET.q2;
    const run=(d,sql)=>{const results=d.exec(sql);return results[results.length-1]||{columns:[],values:[]}};
    const expectedRows=run(db,expected).values;const result=run(db,data.code);
    const other=new SQL.Database();other.run("PRAGMA foreign_keys=ON;");other.run(window.DATASET.schema);other.run("UPDATE OrderItems SET Quantity=Quantity+1 WHERE OrderId=101; UPDATE ProductMaterials SET Price=Price+5 WHERE ProductId=2;");
    const expectedOther=run(other,expected).values;const actualOther=run(other,data.code).values;
    const passed=same(result.values,expectedRows)&&same(actualOther,expectedOther);
    db.close();other.close();self.postMessage({ok:true,passed,result,score:passed?(data.query===1?2:3):0,message:passed?"Результат совпал на двух наборах данных.":"Результат не совпал по значениям или строкам. Проверьте группировку, нормы и соединения."});
  }
}catch(e){self.postMessage({ok:false,error:String(e.message||e)})}
};
