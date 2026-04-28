-- Database initialization script for development
CREATE DATABASE IF NOT EXISTS elizon_dev;
CREATE USER IF NOT EXISTS 'elizon'@'%' IDENTIFIED BY 'elizon_password';
GRANT ALL PRIVILEGES ON elizon_dev.* TO 'elizon'@'%';
FLUSH PRIVILEGES;