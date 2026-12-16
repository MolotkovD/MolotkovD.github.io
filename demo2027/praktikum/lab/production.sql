-- Учебный пример SQL Server; выполняйте в собственной пустой БД.
CREATE TABLE Customers(Id int PRIMARY KEY, Name nvarchar(200) NOT NULL);
CREATE TABLE Products(Id int PRIMARY KEY, Name nvarchar(200) NOT NULL);
CREATE TABLE Materials(Id int PRIMARY KEY, Name nvarchar(200) NOT NULL, Price decimal(12,2) NOT NULL CHECK(Price>=0));
CREATE TABLE Operations(Id int PRIMARY KEY, Name nvarchar(200) NOT NULL, Cost decimal(12,2) NOT NULL CHECK(Cost>=0));
CREATE TABLE Orders(Id int PRIMARY KEY, CustomerId int NOT NULL REFERENCES Customers(Id));
CREATE TABLE OrderItems(OrderId int NOT NULL REFERENCES Orders(Id), ProductId int NOT NULL REFERENCES Products(Id), Quantity int NOT NULL CHECK(Quantity>0), PRIMARY KEY(OrderId, ProductId));
CREATE TABLE ProductMaterials(ProductId int NOT NULL REFERENCES Products(Id), MaterialId int NOT NULL REFERENCES Materials(Id), Norm decimal(12,3) NOT NULL CHECK(Norm>0), PRIMARY KEY(ProductId,MaterialId));
CREATE TABLE ProductOperations(ProductId int NOT NULL REFERENCES Products(Id), OperationId int NOT NULL REFERENCES Operations(Id), PRIMARY KEY(ProductId,OperationId));
-- Импорт JSON; замените строку содержимым предоставленного файла.
DECLARE @json nvarchar(max)=N'[{"Id":1,"Name":"ООО Линия"},{"Id":2,"Name":"ИП Орлова"}]';
INSERT INTO Customers(Id,Name) SELECT Id,Name FROM OPENJSON(@json) WITH (Id int '$.Id', Name nvarchar(200) '$.Name');
INSERT INTO Products VALUES (1,N'Стул'),(2,N'Стол');
INSERT INTO Materials VALUES (1,N'Материал А',20),(2,N'Материал Б',20);
INSERT INTO Operations VALUES (1,N'Распил стула',25),(2,N'Сборка стула',15),(3,N'Распил стола',50),(4,N'Сборка стола',30);
INSERT INTO Orders VALUES (101,1),(102,2);
INSERT INTO OrderItems VALUES(101,1,3),(102,1,2),(102,2,1);
INSERT INTO ProductMaterials VALUES(1,1,2),(1,2,1),(2,1,5),(2,2,2.5);
INSERT INTO ProductOperations VALUES(1,1),(1,2),(2,3),(2,4);
-- Запрос 1
SELECT OrderId, ProductId, SUM(Quantity) AS Qty
FROM OrderItems GROUP BY OrderId,ProductId ORDER BY OrderId,ProductId;
-- Запрос 2
;WITH m AS (
 SELECT pm.ProductId,SUM(pm.Norm * mat.Price) AS Cost
 FROM ProductMaterials pm JOIN Materials mat ON mat.Id=pm.MaterialId GROUP BY pm.ProductId
), o AS (
 SELECT po.ProductId,SUM(op.Cost) AS Cost
 FROM ProductOperations po JOIN Operations op ON op.Id=po.OperationId GROUP BY po.ProductId
)
SELECT i.OrderId,SUM(i.Quantity*(COALESCE(m.Cost,0)+COALESCE(o.Cost,0))) AS Total
FROM OrderItems i LEFT JOIN m ON m.ProductId=i.ProductId LEFT JOIN o ON o.ProductId=i.ProductId
GROUP BY i.OrderId ORDER BY i.OrderId;
