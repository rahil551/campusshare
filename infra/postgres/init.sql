-- Auth service
CREATE USER auth_svc WITH PASSWORD 'auth_dev_pw';
CREATE DATABASE auth_db OWNER auth_svc;

-- User service
CREATE USER user_svc WITH PASSWORD 'user_dev_pw';
CREATE DATABASE user_db OWNER user_svc;

-- File service
CREATE USER file_svc WITH PASSWORD 'file_dev_pw';
CREATE DATABASE file_db OWNER file_svc;


ALTER USER auth_svc CREATEDB;