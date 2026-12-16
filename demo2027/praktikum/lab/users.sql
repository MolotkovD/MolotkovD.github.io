-- Выполняйте только в собственной пустой учебной БД SQL Server.
CREATE TABLE Users(
 Id int IDENTITY(1,1) PRIMARY KEY,
 Login nvarchar(50) NOT NULL UNIQUE,
 FullName nvarchar(100) NOT NULL,
 Role nvarchar(10) NOT NULL CHECK (Role IN ('admin','user')),
 PasswordHash varbinary(32) NOT NULL,
 Salt varbinary(16) NOT NULL,
 Iterations int NOT NULL DEFAULT 600000 CHECK(Iterations>0),
 FailedAttempts int NOT NULL DEFAULT 0 CHECK(FailedAttempts>=0),
 IsBlocked bit NOT NULL DEFAULT 0
);
-- Тестовые учётные записи создавайте через C# с индивидуальными солями.
-- Не используйте открытые пароли или SHA256 без соли.
