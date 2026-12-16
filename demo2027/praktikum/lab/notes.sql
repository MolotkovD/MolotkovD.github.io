-- Учебный SQL Server: выполните в отдельной БД заметок.
CREATE TABLE users (Id int PRIMARY KEY, Login nvarchar(50) NOT NULL UNIQUE);
CREATE TABLE notes (Id int PRIMARY KEY, Title nvarchar(200) NOT NULL, Content nvarchar(max) NOT NULL, CreatedAt date NOT NULL, Id_user int NOT NULL REFERENCES users(Id));
INSERT INTO users VALUES (1,N'student'),(2,N'teacher'),(3,N'no_notes');
INSERT INTO notes VALUES
(1,N'План работы',N'Составить схему.','20270305',1),
(2,N'Список задач',N'Проверить API.','20270415',2),
(3,N'Проверка',N'Проверить JSON.','20270203',1),
(4,N'Документация',N'Заполнить шаблон.','20270507',2),
(5,N'Тесты',N'Текст с "кавычками".'+NCHAR(10)+N'Новая строка.','20270521',1);
SELECT n.Id, n.Title,n.Content,n.CreatedAt,u.Login FROM notes n JOIN users u ON u.Id=n.Id_user ORDER BY n.Id;
