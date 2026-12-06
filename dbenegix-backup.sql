/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.16-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: dbenegix
-- ------------------------------------------------------
-- Server version	10.11.16-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `accountant_subscriptions`
--

DROP TABLE IF EXISTS `accountant_subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `accountant_subscriptions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `accountant_id` int(11) NOT NULL COMMENT 'tbca.fdSiNo',
  `plan_id` varchar(50) NOT NULL,
  `payment_id` int(11) DEFAULT NULL COMMENT 'payments.id if paid',
  `status` enum('active','expired','cancelled') NOT NULL DEFAULT 'active',
  `start_date` datetime NOT NULL,
  `end_date` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_acc_sub` (`accountant_id`,`status`,`end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `accountant_subscriptions`
--

LOCK TABLES `accountant_subscriptions` WRITE;
/*!40000 ALTER TABLE `accountant_subscriptions` DISABLE KEYS */;
/*!40000 ALTER TABLE `accountant_subscriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_settings`
--

DROP TABLE IF EXISTS `admin_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_settings` (
  `setting_key` varchar(50) NOT NULL,
  `setting_value` varchar(255) NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_settings`
--

LOCK TABLES `admin_settings` WRITE;
/*!40000 ALTER TABLE `admin_settings` DISABLE KEYS */;
INSERT INTO `admin_settings` VALUES
('trial_period_days','14','2026-05-16 05:53:29');
/*!40000 ALTER TABLE `admin_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ais_manual_entries`
--

DROP TABLE IF EXISTS `ais_manual_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ais_manual_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  `narration` varchar(500) NOT NULL,
  `amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_ais_manual_company` (`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ais_manual_entries`
--

LOCK TABLES `ais_manual_entries` WRITE;
/*!40000 ALTER TABLE `ais_manual_entries` DISABLE KEYS */;
INSERT INTO `ais_manual_entries` VALUES
(1,'1','employee','1','First',23534.00,'2026-11-28 05:04:45');
/*!40000 ALTER TABLE `ais_manual_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `assessees`
--

DROP TABLE IF EXISTS `assessees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `assessees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `employee_id` varchar(50) NOT NULL,
  `company_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `father_name` varchar(100) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `pan` varchar(10) NOT NULL,
  `aadhar` varchar(12) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(15) DEFAULT NULL,
  `address_line1` varchar(255) DEFAULT NULL,
  `address_line2` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `pincode` varchar(10) DEFAULT NULL,
  `profession` varchar(100) DEFAULT NULL,
  `category` enum('individual','huf','firm','company') DEFAULT 'individual',
  `assessment_year` varchar(10) DEFAULT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_date` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `assessees`
--

LOCK TABLES `assessees` WRITE;
/*!40000 ALTER TABLE `assessees` DISABLE KEYS */;
/*!40000 ALTER TABLE `assessees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ats_168_entries`
--

DROP TABLE IF EXISTS `ats_168_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ats_168_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  `part_code` varchar(20) DEFAULT 'PART-I',
  `sl_no` varchar(20) DEFAULT NULL,
  `deductor_tan` varchar(20) DEFAULT NULL,
  `deductor_pan` varchar(20) DEFAULT NULL,
  `deductor_name` varchar(255) NOT NULL,
  `section_code` varchar(32) DEFAULT NULL,
  `section_description` varchar(255) DEFAULT NULL,
  `transaction_date` date DEFAULT NULL,
  `booking_date` date DEFAULT NULL,
  `booking_status` varchar(50) DEFAULT NULL,
  `remarks` varchar(100) DEFAULT NULL,
  `amount_paid` decimal(15,2) DEFAULT 0.00,
  `tds_deducted` decimal(15,2) DEFAULT 0.00,
  `tds_deposited` decimal(15,2) DEFAULT 0.00,
  `tax_year` varchar(20) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_ats_168_ent_company_date` (`company_id`,`transaction_date`),
  KEY `idx_ats_168_ent_company_tan` (`company_id`,`deductor_tan`),
  KEY `fk_ats_168_import_id` (`import_id`),
  CONSTRAINT `fk_ats_168_import_id` FOREIGN KEY (`import_id`) REFERENCES `ats_168_imports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ats_168_entries`
--

LOCK TABLES `ats_168_entries` WRITE;
/*!40000 ALTER TABLE `ats_168_entries` DISABLE KEYS */;
INSERT INTO `ats_168_entries` VALUES
(1,1,'1','employee','1','PART-I','1.1','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-09-30','2026-10-23','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(2,1,'1','employee','1','PART-I','1.2','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-08-31','2026-10-23','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(3,1,'1','employee','1','PART-I','1.3','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-07-31','2026-10-23','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(4,1,'1','employee','1','PART-I','1.4','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-06-30','2026-07-19','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(5,1,'1','employee','1','PART-I','1.5','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-05-31','2026-07-19','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(6,1,'1','employee','1','PART-I','1.6','JDHS01338B','AARPC0629K','SATENDRA PAL SINGH CHHABR A','1021','393(1) [Table: Sl. No. 5(ii).D(b)] - citizen','2026-04-30','2026-07-19','Final','-',35000.00,3500.00,3500.00,'2026-27','2026-11-28 03:19:29'),
(7,1,'1','employee','1','PART-I','2.1','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-08-31','2026-10-29','Final','-',11556.00,1156.00,1156.00,'2026-27','2026-11-28 03:19:29'),
(8,1,'1','employee','1','PART-I','2.2','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-08-31','2026-10-29','Final','-',45000.00,4500.00,4500.00,'2026-27','2026-11-28 03:19:29'),
(9,1,'1','employee','1','PART-I','2.3','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-08-31','2026-10-29','Final','-',997.00,100.00,100.00,'2026-27','2026-11-28 03:19:29'),
(10,1,'1','employee','1','PART-I','2.4','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-08-31','2026-10-29','Final','-',7433.00,744.00,744.00,'2026-27','2026-11-28 03:19:29'),
(11,1,'1','employee','1','PART-I','2.5','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-06-30','2026-08-02','Final','-',113636.00,11364.00,11364.00,'2026-27','2026-11-28 03:19:29'),
(12,1,'1','employee','1','PART-I','2.6','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-04-30','2026-08-02','Final','-',183934.00,18394.00,18394.00,'2026-27','2026-11-28 03:19:29'),
(13,1,'1','employee','1','PART-I','2.7','CALL01129C','AAACL4159L','NUVOCO VISTAS CORPORATION LIMITED','1033','393(1) [Table: Sl. No. 8(iv)] - profession of any resident.','2026-04-30','2026-08-02','Final','-',1223.00,123.00,123.00,'2026-27','2026-11-28 03:19:29');
/*!40000 ALTER TABLE `ats_168_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ats_168_imports`
--

DROP TABLE IF EXISTS `ats_168_imports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ats_168_imports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  `pan` varchar(20) DEFAULT NULL,
  `assessee_name` varchar(255) DEFAULT NULL,
  `tax_year` varchar(20) DEFAULT NULL,
  `source_file_name` varchar(255) DEFAULT NULL,
  `summary_tds` decimal(15,2) DEFAULT 0.00,
  `summary_tcs` decimal(15,2) DEFAULT 0.00,
  `total_amount_paid` decimal(15,2) DEFAULT 0.00,
  `total_tds_deducted` decimal(15,2) DEFAULT 0.00,
  `total_tds_deposited` decimal(15,2) DEFAULT 0.00,
  `row_count` int(11) DEFAULT 0,
  `imported_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_ats_168_imp_company_ty` (`company_id`,`tax_year`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ats_168_imports`
--

LOCK TABLES `ats_168_imports` WRITE;
/*!40000 ALTER TABLE `ats_168_imports` DISABLE KEYS */;
INSERT INTO `ats_168_imports` VALUES
(1,'1','employee','1','ACKPK7923N','PARMJEET KAUR','2026-27','ATS_ACKPK7923N_2026-27.pdf',62381.00,0.00,623779.00,62381.00,62381.00,13,'2026-11-28 03:19:29');
/*!40000 ALTER TABLE `ats_168_imports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `attributes`
--

DROP TABLE IF EXISTS `attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `attributes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attributes`
--

LOCK TABLES `attributes` WRITE;
/*!40000 ALTER TABLE `attributes` DISABLE KEYS */;
INSERT INTO `attributes` VALUES
(1,'color'),
(2,'imei'),
(3,'brand');
/*!40000 ALTER TABLE `attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_forms`
--

DROP TABLE IF EXISTS `audit_forms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_forms` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` varchar(100) NOT NULL,
  `ca_id` varchar(100) DEFAULT NULL,
  `form_type` varchar(20) NOT NULL,
  `assessment_year` varchar(20) DEFAULT NULL,
  `form_data` longtext NOT NULL,
  `status` varchar(20) DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_company_form` (`company_id`,`form_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_forms`
--

LOCK TABLES `audit_forms` WRITE;
/*!40000 ALTER TABLE `audit_forms` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_forms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `budgets`
--

DROP TABLE IF EXISTS `budgets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `budgets` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('draft','active') DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `budgets`
--

LOCK TABLES `budgets` WRITE;
/*!40000 ALTER TABLE `budgets` DISABLE KEYS */;
/*!40000 ALTER TABLE `budgets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `business_incomes`
--

DROP TABLE IF EXISTS `business_incomes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `business_incomes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `employee_id` varchar(50) NOT NULL,
  `business_name` varchar(255) NOT NULL,
  `business_type` enum('profession','business','commission','other') NOT NULL,
  `registration_number` varchar(100) DEFAULT NULL,
  `financial_year` varchar(10) NOT NULL,
  `gross_receipts` decimal(15,2) DEFAULT 0.00,
  `gross_turnover` decimal(15,2) DEFAULT 0.00,
  `other_income` decimal(15,2) DEFAULT 0.00,
  `total_income` decimal(15,2) DEFAULT 0.00,
  `purchase_of_trading_goods` decimal(15,2) DEFAULT 0.00,
  `direct_expenses` decimal(15,2) DEFAULT 0.00,
  `employee_benefits` decimal(15,2) DEFAULT 0.00,
  `financial_charges` decimal(15,2) DEFAULT 0.00,
  `depreciation` decimal(15,2) DEFAULT 0.00,
  `other_expenses` decimal(15,2) DEFAULT 0.00,
  `total_expenses` decimal(15,2) DEFAULT 0.00,
  `net_profit_loss` decimal(15,2) DEFAULT 0.00,
  `section44AD` tinyint(1) DEFAULT 0,
  `section44ADA` tinyint(1) DEFAULT 0,
  `section44AB` tinyint(1) DEFAULT 0,
  `presumptive_income` decimal(15,2) DEFAULT 0.00,
  `audit_required` tinyint(1) DEFAULT 0,
  `books_profit_loss` decimal(15,2) DEFAULT 0.00,
  `additions` decimal(15,2) DEFAULT 0.00,
  `deductions` decimal(15,2) DEFAULT 0.00,
  `computed_income` decimal(15,2) DEFAULT 0.00,
  `status` enum('draft','finalized') DEFAULT 'draft',
  `created_date` datetime DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `business_incomes`
--

LOCK TABLES `business_incomes` WRITE;
/*!40000 ALTER TABLE `business_incomes` DISABLE KEYS */;
/*!40000 ALTER TABLE `business_incomes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ca_company`
--

DROP TABLE IF EXISTS `ca_company`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ca_company` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ca_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ca_company` (`ca_id`,`company_id`),
  KEY `idx_ca_id` (`ca_id`),
  KEY `idx_company_id` (`company_id`)
) ENGINE=InnoDB AUTO_INCREMENT=73 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ca_company`
--

LOCK TABLES `ca_company` WRITE;
/*!40000 ALTER TABLE `ca_company` DISABLE KEYS */;
INSERT INTO `ca_company` VALUES
(38,14,46,'2026-10-28 17:11:29'),
(69,10,1,'2026-11-25 18:00:56'),
(70,19,1,'2026-11-25 18:00:56');
/*!40000 ALTER TABLE `ca_company` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ca_users`
--

DROP TABLE IF EXISTS `ca_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ca_users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `firm_name` varchar(255) NOT NULL,
  `registration_number` varchar(100) NOT NULL,
  `designation` varchar(255) DEFAULT NULL,
  `membership_number` varchar(100) DEFAULT NULL,
  `pan_number` varchar(20) DEFAULT NULL,
  `udin` varchar(100) DEFAULT NULL,
  `stamp_url` varchar(500) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `status` enum('active','suspended','pending') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `registration_number` (`registration_number`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ca_users`
--

LOCK TABLES `ca_users` WRITE;
/*!40000 ALTER TABLE `ca_users` DISABLE KEYS */;
INSERT INTO `ca_users` VALUES
(10,'Piyush','p@gmail.com','1234567890','CA','12345','CA',NULL,NULL,NULL,NULL,'$2b$10$a3AzN9fMAgeDa8NfJ8F2s.vJemxXRdKEhswqvjIezOZKtPEL57nIy','active','2026-10-13 17:16:32','2026-10-29 16:50:22');
/*!40000 ALTER TABLE `ca_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `capital_gains`
--

DROP TABLE IF EXISTS `capital_gains`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `capital_gains` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `asset_type` varchar(50) DEFAULT NULL,
  `gain_type` varchar(10) DEFAULT NULL,
  `purchase_date` date DEFAULT NULL,
  `sale_date` date DEFAULT NULL,
  `purchase_value` decimal(15,2) DEFAULT NULL,
  `sale_value` decimal(15,2) DEFAULT NULL,
  `indexation_benefit` decimal(15,2) DEFAULT 0.00,
  `exemption_claimed` decimal(15,2) DEFAULT 0.00,
  `description` text DEFAULT NULL,
  `gain_amount` decimal(15,2) DEFAULT NULL,
  `taxable_gain` decimal(15,2) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL,
  `employee_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `capital_gains`
--

LOCK TABLES `capital_gains` WRITE;
/*!40000 ALTER TABLE `capital_gains` DISABLE KEYS */;
/*!40000 ALTER TABLE `capital_gains` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_admin_ledgers_seen`
--

DROP TABLE IF EXISTS `company_admin_ledgers_seen`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_admin_ledgers_seen` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `admin_ledger_id` int(11) NOT NULL,
  `status` enum('imported','dismissed') DEFAULT 'dismissed',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_company_admin_ledger` (`company_id`,`admin_ledger_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_admin_ledgers_seen`
--

LOCK TABLES `company_admin_ledgers_seen` WRITE;
/*!40000 ALTER TABLE `company_admin_ledgers_seen` DISABLE KEYS */;
/*!40000 ALTER TABLE `company_admin_ledgers_seen` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_assignments`
--

DROP TABLE IF EXISTS `company_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_assignments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `assignment_type` enum('accountant_to_user','user_to_accountant') NOT NULL,
  `accountant_id` int(11) NOT NULL COMMENT 'tbca.fdSiNo',
  `user_id` int(11) NOT NULL COMMENT 'tbemployees.id',
  `assigned_by` enum('accountant','user') NOT NULL,
  `status` enum('active','revoked','pending') NOT NULL DEFAULT 'active',
  `assigned_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `revoked_at` timestamp NULL DEFAULT NULL,
  `notes` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_comp_assign` (`company_id`,`status`),
  KEY `idx_accountant_assign` (`accountant_id`,`status`),
  KEY `idx_user_assign` (`user_id`,`status`),
  CONSTRAINT `fk_company_assignments_comp` FOREIGN KEY (`company_id`) REFERENCES `tbcompanies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_assignments`
--

LOCK TABLES `company_assignments` WRITE;
/*!40000 ALTER TABLE `company_assignments` DISABLE KEYS */;
/*!40000 ALTER TABLE `company_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_gst_synced_vouchers`
--

DROP TABLE IF EXISTS `company_gst_synced_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_gst_synced_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `source_company_id` int(11) NOT NULL,
  `source_company_name` varchar(255) DEFAULT NULL,
  `source_company_gst` varchar(50) DEFAULT NULL,
  `source_voucher_type` varchar(50) NOT NULL DEFAULT 'sales',
  `source_voucher_id` int(11) NOT NULL,
  `source_voucher_number` varchar(100) DEFAULT NULL,
  `target_company_id` int(11) NOT NULL,
  `target_company_name` varchar(255) DEFAULT NULL,
  `target_company_gst` varchar(50) DEFAULT NULL,
  `target_voucher_type` varchar(50) NOT NULL DEFAULT 'purchase',
  `target_voucher_id` int(11) NOT NULL,
  `target_voucher_number` varchar(100) DEFAULT NULL,
  `sync_status` varchar(50) DEFAULT 'synced',
  `total_amount` decimal(15,2) DEFAULT 0.00,
  `synced_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_source_voucher` (`source_company_id`,`source_voucher_type`,`source_voucher_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_gst_synced_vouchers`
--

LOCK TABLES `company_gst_synced_vouchers` WRITE;
/*!40000 ALTER TABLE `company_gst_synced_vouchers` DISABLE KEYS */;
INSERT INTO `company_gst_synced_vouchers` VALUES
(2,47,'Mp_Traders','20ABCDE1234F1Z5','sales',1066,'b2b/1/26-27',1,'ApnoTax solutions','20AAACL4159L1ZE','purchase',1175,'PRV/26-27/000002','synced',3543.20,'2026-12-03 17:22:14','2026-10-30 18:42:53');
/*!40000 ALTER TABLE `company_gst_synced_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_subscriptions`
--

DROP TABLE IF EXISTS `company_subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_subscriptions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `plan_id` int(11) DEFAULT NULL,
  `payment_id` varchar(255) DEFAULT NULL,
  `plan` varchar(50) DEFAULT NULL,
  `is_trial` tinyint(1) NOT NULL DEFAULT 1,
  `status` enum('active','expired','cancelled') NOT NULL DEFAULT 'active',
  `start_date` datetime NOT NULL,
  `end_date` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  CONSTRAINT `fk_company_subscriptions_company` FOREIGN KEY (`company_id`) REFERENCES `tbcompanies` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_subscriptions`
--

LOCK TABLES `company_subscriptions` WRITE;
/*!40000 ALTER TABLE `company_subscriptions` DISABLE KEYS */;
INSERT INTO `company_subscriptions` VALUES
(1,1,NULL,NULL,'trial',0,'active','2026-04-01 00:00:00','2027-03-31 00:00:00','2026-05-01 07:14:19','2026-05-16 05:53:51'),
(5,20,NULL,NULL,'trial',1,'active','2026-10-13 10:21:09','2026-10-27 10:21:09','2026-10-13 17:21:09','2026-10-13 17:21:09'),
(6,46,NULL,NULL,'active_pro',0,'expired','2026-10-28 10:11:29','2026-10-29 08:50:35','2026-10-28 17:11:29','2026-10-29 15:50:35'),
(7,47,NULL,NULL,'trial',1,'active','2026-10-30 10:07:08','2026-11-13 10:07:08','2026-10-30 17:07:08','2026-10-30 17:07:08');
/*!40000 ALTER TABLE `company_subscriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cost_centers`
--

DROP TABLE IF EXISTS `cost_centers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `cost_centers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `category` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cost_centers`
--

LOCK TABLES `cost_centers` WRITE;
/*!40000 ALTER TABLE `cost_centers` DISABLE KEYS */;
/*!40000 ALTER TABLE `cost_centers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `credit_voucher_accounts`
--

DROP TABLE IF EXISTS `credit_voucher_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `credit_voucher_accounts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `narration` varchar(255) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `ledgerId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`),
  CONSTRAINT `credit_voucher_accounts_ibfk_1` FOREIGN KEY (`voucher_id`) REFERENCES `credit_vouchers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `credit_voucher_accounts`
--

LOCK TABLES `credit_voucher_accounts` WRITE;
/*!40000 ALTER TABLE `credit_voucher_accounts` DISABLE KEYS */;
/*!40000 ALTER TABLE `credit_voucher_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `credit_voucher_double_entry`
--

DROP TABLE IF EXISTS `credit_voucher_double_entry`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `credit_voucher_double_entry` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `ledgerId` int(11) DEFAULT NULL,
  `type` enum('debit','credit') DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`),
  CONSTRAINT `credit_voucher_double_entry_ibfk_1` FOREIGN KEY (`voucher_id`) REFERENCES `credit_vouchers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `credit_voucher_double_entry`
--

LOCK TABLES `credit_voucher_double_entry` WRITE;
/*!40000 ALTER TABLE `credit_voucher_double_entry` DISABLE KEYS */;
/*!40000 ALTER TABLE `credit_voucher_double_entry` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `credit_voucher_items`
--

DROP TABLE IF EXISTS `credit_voucher_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `credit_voucher_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `itemId` int(11) DEFAULT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `discount` decimal(10,2) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`),
  CONSTRAINT `credit_voucher_items_ibfk_1` FOREIGN KEY (`voucher_id`) REFERENCES `credit_vouchers` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `credit_voucher_items`
--

LOCK TABLES `credit_voucher_items` WRITE;
/*!40000 ALTER TABLE `credit_voucher_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `credit_voucher_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `credit_vouchers`
--

DROP TABLE IF EXISTS `credit_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `credit_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date DEFAULT NULL,
  `number` varchar(50) DEFAULT NULL,
  `mode` enum('item-invoice','accounting-invoice','as-voucher') DEFAULT NULL,
  `partyId` int(11) DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `employee_id` int(11) DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `credit_vouchers`
--

LOCK TABLES `credit_vouchers` WRITE;
/*!40000 ALTER TABLE `credit_vouchers` DISABLE KEYS */;
/*!40000 ALTER TABLE `credit_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `currencies`
--

DROP TABLE IF EXISTS `currencies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `currencies` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(10) NOT NULL,
  `symbol` varchar(10) DEFAULT NULL,
  `name` varchar(100) NOT NULL,
  `exchange_rate` decimal(15,2) DEFAULT 1.00,
  `is_base` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_currency_per_scope` (`code`,`company_id`,`owner_type`,`owner_id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `currencies`
--

LOCK TABLES `currencies` WRITE;
/*!40000 ALTER TABLE `currencies` DISABLE KEYS */;
/*!40000 ALTER TABLE `currencies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `debit_note_entries`
--

DROP TABLE IF EXISTS `debit_note_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `debit_note_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) NOT NULL,
  `item_id` int(11) DEFAULT NULL,
  `hsn_code` varchar(50) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `unit` varchar(20) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `discount` decimal(10,2) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`),
  CONSTRAINT `debit_note_entries_ibfk_1` FOREIGN KEY (`voucher_id`) REFERENCES `debit_note_vouchers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `debit_note_entries`
--

LOCK TABLES `debit_note_entries` WRITE;
/*!40000 ALTER TABLE `debit_note_entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `debit_note_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `debit_note_vouchers`
--

DROP TABLE IF EXISTS `debit_note_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `debit_note_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `number` varchar(50) DEFAULT NULL,
  `mode` varchar(50) DEFAULT NULL,
  `party_id` int(11) DEFAULT NULL,
  `sales_ledger_id` int(11) DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `debit_note_vouchers`
--

LOCK TABLES `debit_note_vouchers` WRITE;
/*!40000 ALTER TABLE `debit_note_vouchers` DISABLE KEYS */;
/*!40000 ALTER TABLE `debit_note_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `deductees`
--

DROP TABLE IF EXISTS `deductees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `deductees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `pan` varchar(20) NOT NULL,
  `category` enum('individual','company','huf','firm','aop','trust') NOT NULL,
  `address` text DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `tds_section` varchar(20) DEFAULT NULL,
  `rate` decimal(5,2) DEFAULT NULL,
  `threshold` decimal(15,2) DEFAULT NULL,
  `total_deducted` decimal(15,2) DEFAULT 0.00,
  `last_deduction` date DEFAULT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `pan` (`pan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `deductees`
--

LOCK TABLES `deductees` WRITE;
/*!40000 ALTER TABLE `deductees` DISABLE KEYS */;
/*!40000 ALTER TABLE `deductees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_entries`
--

DROP TABLE IF EXISTS `delivery_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `delivery_item_id` int(11) NOT NULL,
  `ledger_id` int(11) NOT NULL,
  `quantity` decimal(10,2) DEFAULT 0.00,
  `rate` decimal(10,2) DEFAULT 0.00,
  `amount` decimal(10,2) DEFAULT 0.00,
  PRIMARY KEY (`id`),
  KEY `delivery_item_id` (`delivery_item_id`),
  CONSTRAINT `delivery_entries_ibfk_1` FOREIGN KEY (`delivery_item_id`) REFERENCES `delivery_items` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_entries`
--

LOCK TABLES `delivery_entries` WRITE;
/*!40000 ALTER TABLE `delivery_entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_items`
--

DROP TABLE IF EXISTS `delivery_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `number` varchar(255) DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_items`
--

LOCK TABLES `delivery_items` WRITE;
/*!40000 ALTER TABLE `delivery_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fifo_categories`
--

DROP TABLE IF EXISTS `fifo_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `fifo_categories` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fifo_categories`
--

LOCK TABLES `fifo_categories` WRITE;
/*!40000 ALTER TABLE `fifo_categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `fifo_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fifo_settings`
--

DROP TABLE IF EXISTS `fifo_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `fifo_settings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `key_name` varchar(100) NOT NULL,
  `key_value` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `key_name` (`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fifo_settings`
--

LOCK TABLES `fifo_settings` WRITE;
/*!40000 ALTER TABLE `fifo_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `fifo_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fifo_transactions`
--

DROP TABLE IF EXISTS `fifo_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `fifo_transactions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `type` enum('purchase','sale','adjustment') NOT NULL,
  `item_id` int(11) NOT NULL,
  `item_code` varchar(50) DEFAULT NULL,
  `item_name` varchar(255) DEFAULT NULL,
  `quantity` decimal(12,3) NOT NULL,
  `rate` decimal(12,2) NOT NULL,
  `batch_number` varchar(50) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `remaining_quantity` decimal(12,3) NOT NULL,
  `is_consumed` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `item_id` (`item_id`),
  CONSTRAINT `fifo_transactions_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fifo_transactions`
--

LOCK TABLES `fifo_transactions` WRITE;
/*!40000 ALTER TABLE `fifo_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `fifo_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `godown_allocations`
--

DROP TABLE IF EXISTS `godown_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `godown_allocations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `stockItemId` int(11) NOT NULL,
  `godownId` int(11) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT 0.00,
  `value` decimal(10,2) DEFAULT 0.00,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `stockItemId` (`stockItemId`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `godown_allocations`
--

LOCK TABLES `godown_allocations` WRITE;
/*!40000 ALTER TABLE `godown_allocations` DISABLE KEYS */;
/*!40000 ALTER TABLE `godown_allocations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `godowns`
--

DROP TABLE IF EXISTS `godowns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `godowns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `address` text DEFAULT NULL,
  `description` text DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `godowns`
--

LOCK TABLES `godowns` WRITE;
/*!40000 ALTER TABLE `godowns` DISABLE KEYS */;
INSERT INTO `godowns` VALUES
(1,'Dhanbad','vigyan vihar colony near hawai adda dhanbad','',1,'employee',1),
(5,'adsf','adf','asdf',1,'employee',1);
/*!40000 ALTER TABLE `godowns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr1_b2b_invoices`
--

DROP TABLE IF EXISTS `gstr1_b2b_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr1_b2b_invoices` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `ctin` varchar(20) NOT NULL,
  `inum` varchar(100) NOT NULL,
  `idt` varchar(30) DEFAULT NULL,
  `idt_norm` date DEFAULT NULL,
  `inv_typ` varchar(20) DEFAULT 'R',
  `pos` varchar(20) DEFAULT '-',
  `rt` varchar(50) DEFAULT '-',
  `txval` decimal(15,2) DEFAULT 0.00,
  `camt` decimal(15,2) DEFAULT 0.00,
  `samt` decimal(15,2) DEFAULT 0.00,
  `iamt` decimal(15,2) DEFAULT 0.00,
  `csamt` decimal(15,2) DEFAULT 0.00,
  `val` decimal(15,2) DEFAULT NULL,
  `raw_items` longtext DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_b2b_import_id` (`import_id`),
  KEY `idx_b2b_company_id` (`company_id`),
  KEY `idx_b2b_ctin` (`ctin`),
  KEY `idx_b2b_inum` (`inum`),
  KEY `idx_b2b_idt_norm` (`idt_norm`),
  CONSTRAINT `fk_b2b_import` FOREIGN KEY (`import_id`) REFERENCES `gstr1_imports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=68 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr1_b2b_invoices`
--

LOCK TABLES `gstr1_b2b_invoices` WRITE;
/*!40000 ALTER TABLE `gstr1_b2b_invoices` DISABLE KEYS */;
INSERT INTO `gstr1_b2b_invoices` VALUES
(46,4,1,1,'20ABOPN5478J1Z9','mpt/132/26-27','04-09-2026','2026-09-04','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,172480.00,NULL,'2026-10-23 18:00:11'),
(47,4,1,2,'20ABOPN5478J1Z9','mpt/138/26-27','14-09-2026','2026-09-14','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(48,4,1,3,'20ABOPN5478J1Z9','mpt/144/26-27','25-09-2026','2026-09-25','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(49,4,1,4,'20ABOPN5478J1Z9','mpt/131/26-27','04-09-2026','2026-09-04','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,172480.00,NULL,'2026-10-23 18:00:11'),
(50,4,1,5,'20ABOPN5478J1Z9','mpt/149/26-27','30-09-2026','2026-09-30','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(51,4,1,6,'20ABOPN5478J1Z9','mpt/140/26-27','24-09-2026','2026-09-24','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(52,4,1,7,'20ABOPN5478J1Z9','mpt/150/26-27','30-09-2026','2026-09-30','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(53,4,1,8,'20ABOPN5478J1Z9','mpt/139/26-27','24-09-2026','2026-09-24','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(54,4,1,9,'20ABOPN5478J1Z9','mpt/137/26-27','14-09-2026','2026-09-14','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(55,4,1,10,'20ABOPN5478J1Z9','mpt/145/26-27','25-09-2026','2026-09-25','R','20','18%',154000.00,13860.00,13860.00,0.00,0.00,181720.00,NULL,'2026-10-23 18:00:11'),
(56,4,1,11,'20BBRPY6641L1ZZ','MPT/148/26-27','25-09-2026','2026-09-25','R','20','18%',160500.00,14445.00,14445.00,0.00,0.00,189390.00,NULL,'2026-10-23 18:00:11'),
(57,4,1,12,'20BBRPY6641L1ZZ','MPT/142/26-27','24-09-2026','2026-09-24','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(58,4,1,13,'20BBRPY6641L1ZZ','MPT/141/26-27','24-09-2026','2026-09-24','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(59,4,1,14,'20BBRPY6641L1ZZ','MPT/151/26-27','30-09-2026','2026-09-30','R','20','18%',160500.00,14445.00,14445.00,0.00,0.00,189390.00,NULL,'2026-10-23 18:00:11'),
(60,4,1,15,'20BBRPY6641L1ZZ','MPT/136/26-27','14-09-2026','2026-09-14','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(61,4,1,16,'20BBRPY6641L1ZZ','MPT/134/26-27','14-09-2026','2026-09-14','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(62,4,1,17,'20BBRPY6641L1ZZ','MPT/146/26-27','25-09-2026','2026-09-25','R','20','18%',160500.00,14445.00,14445.00,0.00,0.00,189390.00,NULL,'2026-10-23 18:00:11'),
(63,4,1,18,'20BBRPY6641L1ZZ','MPT/143/26-27','24-09-2026','2026-09-24','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(64,4,1,19,'20BBRPY6641L1ZZ','MPT/147/26-27','25-09-2026','2026-09-25','R','20','18%',160500.00,14445.00,14445.00,0.00,0.00,189390.00,NULL,'2026-10-23 18:00:11'),
(65,4,1,20,'20BBRPY6641L1ZZ','MPT/133/26-27','14-09-2026','2026-09-14','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(66,4,1,21,'20BBRPY6641L1ZZ','MPT/135/26-27','14-09-2026','2026-09-14','R','20','18%',155000.00,13950.00,13950.00,0.00,0.00,182900.00,NULL,'2026-10-23 18:00:11'),
(67,4,1,22,'20DYWPD7602G1ZI','MPT/130/26-27','04-09-2026','2026-09-04','R','20','18%',170500.00,15345.00,15345.00,0.00,0.00,200000.00,NULL,'2026-10-23 18:00:11');
/*!40000 ALTER TABLE `gstr1_b2b_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr1_b2c_summaries`
--

DROP TABLE IF EXISTS `gstr1_b2c_summaries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr1_b2c_summaries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `pos` varchar(20) DEFAULT '-',
  `sply_ty` varchar(50) DEFAULT '-',
  `typ` varchar(50) DEFAULT '-',
  `rt` varchar(20) DEFAULT '-',
  `txval` decimal(15,2) DEFAULT 0.00,
  `camt` decimal(15,2) DEFAULT 0.00,
  `samt` decimal(15,2) DEFAULT 0.00,
  `iamt` decimal(15,2) DEFAULT 0.00,
  `csamt` decimal(15,2) DEFAULT 0.00,
  `flag` varchar(20) DEFAULT '-',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_b2c_import_id` (`import_id`),
  KEY `idx_b2c_company_id` (`company_id`),
  CONSTRAINT `fk_b2c_import` FOREIGN KEY (`import_id`) REFERENCES `gstr1_imports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr1_b2c_summaries`
--

LOCK TABLES `gstr1_b2c_summaries` WRITE;
/*!40000 ALTER TABLE `gstr1_b2c_summaries` DISABLE KEYS */;
INSERT INTO `gstr1_b2c_summaries` VALUES
(4,4,1,1,'20','INTRA','OE','18%',1955800.00,176022.00,176022.00,0.00,0.00,'N','2026-10-23 18:00:11');
/*!40000 ALTER TABLE `gstr1_b2c_summaries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr1_imports`
--

DROP TABLE IF EXISTS `gstr1_imports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr1_imports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) DEFAULT 'company',
  `owner_id` int(11) DEFAULT NULL,
  `gstin` varchar(20) DEFAULT '',
  `return_period` varchar(20) NOT NULL,
  `financial_year` varchar(20) DEFAULT NULL,
  `filing_typ` varchar(50) DEFAULT NULL,
  `fil_dt` date DEFAULT NULL,
  `gt` decimal(15,2) DEFAULT 0.00,
  `cur_gt` decimal(15,2) DEFAULT 0.00,
  `version` varchar(20) DEFAULT NULL,
  `hash` varchar(255) DEFAULT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_size_bytes` bigint(20) DEFAULT 0,
  `total_b2b_taxable` decimal(15,2) DEFAULT 0.00,
  `total_b2b_tax` decimal(15,2) DEFAULT 0.00,
  `total_b2b_val` decimal(15,2) DEFAULT 0.00,
  `total_b2c_taxable` decimal(15,2) DEFAULT 0.00,
  `total_b2c_tax` decimal(15,2) DEFAULT 0.00,
  `b2b_count` int(11) DEFAULT 0,
  `b2c_count` int(11) DEFAULT 0,
  `raw_json` longtext DEFAULT NULL,
  `imported_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_gstr1_company` (`company_id`),
  KEY `idx_gstr1_period` (`return_period`),
  KEY `idx_gstr1_gstin` (`gstin`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr1_imports`
--

LOCK TABLES `gstr1_imports` WRITE;
/*!40000 ALTER TABLE `gstr1_imports` DISABLE KEYS */;
INSERT INTO `gstr1_imports` VALUES
(4,1,'company',NULL,'20ACKPK7923N1ZC','092026','2026-27','M','2026-10-11',0.00,0.00,NULL,NULL,'returns_22102026_R1_20ACKPK7923N1ZC_offline_others_0.json',10634,3437500.00,618750.00,4036580.00,1955800.00,352044.00,22,1,NULL,'2026-10-23 18:00:11','2026-10-23 18:00:11','2026-10-23 18:00:11');
/*!40000 ALTER TABLE `gstr1_imports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2a_b2b_invoices`
--

DROP TABLE IF EXISTS `gstr2a_b2b_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2a_b2b_invoices` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `ctin` varchar(32) DEFAULT NULL,
  `trdnm` varchar(255) DEFAULT NULL,
  `cfs` varchar(16) DEFAULT NULL,
  `inum` varchar(100) DEFAULT NULL,
  `idt` varchar(32) DEFAULT NULL,
  `idt_norm` date DEFAULT NULL,
  `inv_typ` varchar(16) DEFAULT 'R',
  `pos` varchar(16) DEFAULT NULL,
  `rchrg` varchar(8) DEFAULT 'N',
  `txval` decimal(14,2) DEFAULT 0.00,
  `camt` decimal(14,2) DEFAULT 0.00,
  `samt` decimal(14,2) DEFAULT 0.00,
  `iamt` decimal(14,2) DEFAULT 0.00,
  `csamt` decimal(14,2) DEFAULT 0.00,
  `val` decimal(14,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_gstr2a_b2b_imp` (`import_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2a_b2b_invoices`
--

LOCK TABLES `gstr2a_b2b_invoices` WRITE;
/*!40000 ALTER TABLE `gstr2a_b2b_invoices` DISABLE KEYS */;
/*!40000 ALTER TABLE `gstr2a_b2b_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2a_cdnr_notes`
--

DROP TABLE IF EXISTS `gstr2a_cdnr_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2a_cdnr_notes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `ctin` varchar(32) DEFAULT NULL,
  `trdnm` varchar(255) DEFAULT NULL,
  `cfs` varchar(16) DEFAULT NULL,
  `ntnum` varchar(100) DEFAULT NULL,
  `dt` varchar(32) DEFAULT NULL,
  `dt_norm` date DEFAULT NULL,
  `typ` varchar(16) DEFAULT 'C',
  `pos` varchar(16) DEFAULT NULL,
  `rchrg` varchar(8) DEFAULT 'N',
  `txval` decimal(14,2) DEFAULT 0.00,
  `camt` decimal(14,2) DEFAULT 0.00,
  `samt` decimal(14,2) DEFAULT 0.00,
  `iamt` decimal(14,2) DEFAULT 0.00,
  `csamt` decimal(14,2) DEFAULT 0.00,
  `val` decimal(14,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_gstr2a_cdnr_imp` (`import_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2a_cdnr_notes`
--

LOCK TABLES `gstr2a_cdnr_notes` WRITE;
/*!40000 ALTER TABLE `gstr2a_cdnr_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `gstr2a_cdnr_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2a_imports`
--

DROP TABLE IF EXISTS `gstr2a_imports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2a_imports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) DEFAULT 'company',
  `owner_id` int(11) DEFAULT NULL,
  `gstin` varchar(32) DEFAULT NULL,
  `return_period` varchar(32) NOT NULL DEFAULT 'UNKNOWN',
  `financial_year` varchar(16) DEFAULT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_size_bytes` int(11) DEFAULT 0,
  `total_b2b_taxable` decimal(16,2) DEFAULT 0.00,
  `total_b2b_tax` decimal(16,2) DEFAULT 0.00,
  `total_b2b_val` decimal(16,2) DEFAULT 0.00,
  `total_cdnr_taxable` decimal(16,2) DEFAULT 0.00,
  `total_cdnr_tax` decimal(16,2) DEFAULT 0.00,
  `total_cdnr_val` decimal(16,2) DEFAULT 0.00,
  `b2b_count` int(11) DEFAULT 0,
  `cdnr_count` int(11) DEFAULT 0,
  `raw_json` longtext DEFAULT NULL,
  `imported_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_gstr2a_company_period` (`company_id`,`return_period`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2a_imports`
--

LOCK TABLES `gstr2a_imports` WRITE;
/*!40000 ALTER TABLE `gstr2a_imports` DISABLE KEYS */;
/*!40000 ALTER TABLE `gstr2a_imports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2b_b2b_invoices`
--

DROP TABLE IF EXISTS `gstr2b_b2b_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2b_b2b_invoices` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `ctin` varchar(20) NOT NULL,
  `trdnm` varchar(255) DEFAULT '',
  `inum` varchar(100) NOT NULL,
  `idt` varchar(30) DEFAULT NULL,
  `idt_norm` date DEFAULT NULL,
  `inv_typ` varchar(20) DEFAULT 'R',
  `pos` varchar(20) DEFAULT '-',
  `rev` varchar(10) DEFAULT 'N',
  `itcavl` varchar(10) DEFAULT 'Y',
  `rsn` varchar(255) DEFAULT '',
  `ims_status` varchar(20) DEFAULT 'N',
  `txval` decimal(15,2) DEFAULT 0.00,
  `camt` decimal(15,2) DEFAULT 0.00,
  `samt` decimal(15,2) DEFAULT 0.00,
  `iamt` decimal(15,2) DEFAULT 0.00,
  `csamt` decimal(15,2) DEFAULT 0.00,
  `val` decimal(15,2) DEFAULT NULL,
  `supprd` varchar(20) DEFAULT NULL,
  `supfildt` varchar(30) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_2b_b2b_import_id` (`import_id`),
  KEY `idx_2b_b2b_company_id` (`company_id`),
  KEY `idx_2b_b2b_ctin` (`ctin`),
  KEY `idx_2b_b2b_inum` (`inum`),
  KEY `idx_2b_b2b_idt_norm` (`idt_norm`),
  CONSTRAINT `fk_2b_b2b_import` FOREIGN KEY (`import_id`) REFERENCES `gstr2b_imports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=416 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2b_b2b_invoices`
--

LOCK TABLES `gstr2b_b2b_invoices` WRITE;
/*!40000 ALTER TABLE `gstr2b_b2b_invoices` DISABLE KEYS */;
INSERT INTO `gstr2b_b2b_invoices` VALUES
(333,5,1,1,'20AABCM4621M1ZR','MONGIA STEEL LIMITED','MSL/26-27/5980','04-09-2026','2026-09-04','R','20','N','Y','','N',1008007.92,90720.71,90720.71,0.00,0.00,1189449.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(334,5,1,2,'20AABCM4621M1ZR','MONGIA STEEL LIMITED','MSL/26-27/6471','14-09-2026','2026-09-14','R','20','N','Y','','N',100474.40,9042.70,9042.70,0.00,0.00,118560.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(335,5,1,3,'20AABCM4621M1ZR','MONGIA STEEL LIMITED','MSL/26-27/6472','14-09-2026','2026-09-14','R','20','N','Y','','N',149745.50,13477.10,13477.10,0.00,0.00,176700.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(336,5,1,4,'20AAEHB1605G1Z8','M/S SASWAT MULTICOM','B2B/S/F27/01693','10-09-2026','2026-09-10','R','20','N','Y','','N',423690.00,38132.10,38132.10,0.00,0.00,499954.00,'092026','05-10-2026','2026-10-24 16:50:04'),
(337,5,1,5,'19AAACL4159L1Z5','NUVOCO VISTAS CORPORATION LIMITED','262511139892','30-09-2026','2026-09-30','R','20','N','Y','','N',155932.20,0.00,0.00,28067.80,0.00,184000.00,'092026','08-10-2026','2026-10-24 16:50:04'),
(338,5,1,6,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411085981','03-09-2026','2026-09-03','R','20','N','Y','','N',62372.88,5613.56,5613.56,0.00,0.00,73600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(339,5,1,7,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411085982','03-09-2026','2026-09-03','R','20','N','Y','','N',145084.74,13057.63,13057.63,0.00,0.00,171200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(340,5,1,8,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411086161','03-09-2026','2026-09-03','R','20','N','Y','','N',93559.32,8420.34,8420.34,0.00,0.00,110400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(341,5,1,9,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411086162','03-09-2026','2026-09-03','R','20','N','Y','','N',103728.82,9335.59,9335.59,0.00,0.00,122400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(342,5,1,10,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411087088','05-09-2026','2026-09-05','R','20','N','Y','','N',181355.94,16322.03,16322.03,0.00,0.00,214000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(343,5,1,11,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411087628','06-09-2026','2026-09-06','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(344,5,1,12,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411087629','06-09-2026','2026-09-06','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(345,5,1,13,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411087630','06-09-2026','2026-09-06','R','20','N','Y','','N',42474.58,3822.71,3822.71,0.00,0.00,50120.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(346,5,1,14,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411087650','06-09-2026','2026-09-06','R','20','N','Y','','N',6067.80,546.10,546.10,0.00,0.00,7160.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(347,5,1,15,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411088185','08-09-2026','2026-09-08','R','20','N','Y','','N',155932.20,14033.90,14033.90,0.00,0.00,184000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(348,5,1,16,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411089840','10-09-2026','2026-09-10','R','20','N','Y','','N',155932.20,14033.90,14033.90,0.00,0.00,184000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(349,5,1,17,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411089842','10-09-2026','2026-09-10','R','20','N','Y','','N',62237.28,5601.36,5601.36,0.00,0.00,73440.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(350,5,1,18,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411089856','11-09-2026','2026-09-11','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(351,5,1,19,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411089861','11-09-2026','2026-09-11','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(352,5,1,20,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411089978','11-09-2026','2026-09-11','R','20','N','Y','','N',155932.20,14033.90,14033.90,0.00,0.00,184000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(353,5,1,21,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090051','11-09-2026','2026-09-11','R','20','N','Y','','N',9796.60,881.69,881.69,0.00,0.00,11560.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(354,5,1,22,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090234','11-09-2026','2026-09-11','R','20','N','Y','','N',187118.64,16840.68,16840.68,0.00,0.00,220800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(355,5,1,23,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090618','12-09-2026','2026-09-12','R','20','N','Y','','N',155932.20,14033.90,14033.90,0.00,0.00,184000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(356,5,1,24,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090751','12-09-2026','2026-09-12','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(357,5,1,25,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090921','13-09-2026','2026-09-13','R','20','N','Y','','N',69152.54,6223.73,6223.73,0.00,0.00,81600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(358,5,1,26,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090922','13-09-2026','2026-09-13','R','20','N','Y','','N',93559.32,8420.34,8420.34,0.00,0.00,110400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(359,5,1,27,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090924','13-09-2026','2026-09-13','R','20','N','Y','','N',69152.54,6223.73,6223.73,0.00,0.00,81600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(360,5,1,28,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411090925','13-09-2026','2026-09-13','R','20','N','Y','','N',124745.76,11227.12,11227.12,0.00,0.00,147200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(361,5,1,29,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091225','14-09-2026','2026-09-14','R','20','N','Y','','N',93559.32,8420.34,8420.34,0.00,0.00,110400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(362,5,1,30,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091226','14-09-2026','2026-09-14','R','20','N','Y','','N',72542.38,6528.81,6528.81,0.00,0.00,85600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(363,5,1,31,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091534','14-09-2026','2026-09-14','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(364,5,1,32,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091535','14-09-2026','2026-09-14','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(365,5,1,33,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091536','14-09-2026','2026-09-14','R','20','N','Y','','N',42118.64,3790.68,3790.68,0.00,0.00,49700.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(366,5,1,34,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091538','14-09-2026','2026-09-14','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(367,5,1,35,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091540','14-09-2026','2026-09-14','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(368,5,1,36,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091541','14-09-2026','2026-09-14','R','20','N','Y','','N',12033.90,1083.05,1083.05,0.00,0.00,14200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(369,5,1,37,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091542','14-09-2026','2026-09-14','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(370,5,1,38,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091543','14-09-2026','2026-09-14','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(371,5,1,39,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091545','14-09-2026','2026-09-14','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(372,5,1,40,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091546','14-09-2026','2026-09-14','R','20','N','Y','','N',24067.80,2166.10,2166.10,0.00,0.00,28400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(373,5,1,41,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091547','14-09-2026','2026-09-14','R','20','N','Y','','N',40169.50,3615.25,3615.25,0.00,0.00,47400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(374,5,1,42,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091549','14-09-2026','2026-09-14','R','20','N','Y','','N',26779.66,2410.17,2410.17,0.00,0.00,31600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(375,5,1,43,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091550','14-09-2026','2026-09-14','R','20','N','Y','','N',60254.24,5422.88,5422.88,0.00,0.00,71100.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(376,5,1,44,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091551','14-09-2026','2026-09-14','R','20','N','Y','','N',40169.50,3615.25,3615.25,0.00,0.00,47400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(377,5,1,45,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411091553','14-09-2026','2026-09-14','R','20','N','Y','','N',60254.24,5422.88,5422.88,0.00,0.00,71100.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(378,5,1,46,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411092234','16-09-2026','2026-09-16','R','20','N','Y','','N',217627.12,19586.44,19586.44,0.00,0.00,256800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(379,5,1,47,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411092248','16-09-2026','2026-09-16','R','20','N','Y','','N',155932.20,14033.90,14033.90,0.00,0.00,184000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(380,5,1,48,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411092754','16-09-2026','2026-09-16','R','20','N','Y','','N',10608.51,954.77,954.77,0.00,0.00,12518.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(381,5,1,49,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094112','20-09-2026','2026-09-20','R','20','N','Y','','N',187118.64,16840.68,16840.68,0.00,0.00,220800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(382,5,1,50,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094487','20-09-2026','2026-09-20','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(383,5,1,51,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094603','20-09-2026','2026-09-20','R','20','N','Y','','N',145084.74,13057.63,13057.63,0.00,0.00,171200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(384,5,1,52,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094604','20-09-2026','2026-09-20','R','20','N','Y','','N',62372.88,5613.56,5613.56,0.00,0.00,73600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(385,5,1,53,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094655','21-09-2026','2026-09-21','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(386,5,1,54,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411094663','21-09-2026','2026-09-21','R','20','N','Y','','N',187118.64,16840.68,16840.68,0.00,0.00,220800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(387,5,1,55,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095366','21-09-2026','2026-09-21','R','20','N','Y','','N',90254.24,8122.88,8122.88,0.00,0.00,106500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(388,5,1,56,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095367','21-09-2026','2026-09-21','R','20','N','Y','','N',33474.58,3012.71,3012.71,0.00,0.00,39500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(389,5,1,57,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095368','21-09-2026','2026-09-21','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(390,5,1,58,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095370','21-09-2026','2026-09-21','R','20','N','Y','','N',24067.80,2166.10,2166.10,0.00,0.00,28400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(391,5,1,59,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095375','21-09-2026','2026-09-21','R','20','N','Y','','N',60169.50,5415.25,5415.25,0.00,0.00,71000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(392,5,1,60,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095376','21-09-2026','2026-09-21','R','20','N','Y','','N',42118.64,3790.68,3790.68,0.00,0.00,49700.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(393,5,1,61,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095378','21-09-2026','2026-09-21','R','20','N','Y','','N',60169.50,5415.25,5415.25,0.00,0.00,71000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(394,5,1,62,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095379','21-09-2026','2026-09-21','R','20','N','Y','','N',48135.60,4332.20,4332.20,0.00,0.00,56800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(395,5,1,63,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095416','21-09-2026','2026-09-21','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(396,5,1,64,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411095942','23-09-2026','2026-09-23','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(397,5,1,65,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096075','23-09-2026','2026-09-23','R','20','N','Y','','N',103728.82,9335.59,9335.59,0.00,0.00,122400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(398,5,1,66,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096076','23-09-2026','2026-09-23','R','20','N','Y','','N',93559.32,8420.34,8420.34,0.00,0.00,110400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(399,5,1,67,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096221','24-09-2026','2026-09-24','R','20','N','Y','','N',172881.36,15559.32,15559.32,0.00,0.00,204000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(400,5,1,68,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096474','24-09-2026','2026-09-24','R','20','N','Y','','N',33474.58,3012.71,3012.71,0.00,0.00,39500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(401,5,1,69,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096475','24-09-2026','2026-09-24','R','20','N','Y','','N',36101.70,3249.15,3249.15,0.00,0.00,42600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(402,5,1,70,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096476','24-09-2026','2026-09-24','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(403,5,1,71,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096738','25-09-2026','2026-09-25','R','20','N','Y','','N',11179.60,1006.16,1006.16,0.00,0.00,13192.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(404,5,1,72,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411096739','25-09-2026','2026-09-25','R','20','N','Y','','N',8261.03,743.49,743.49,0.00,0.00,9748.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(405,5,1,73,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411098155','28-09-2026','2026-09-28','R','20','N','Y','','N',35169.50,3165.25,3165.25,0.00,0.00,41500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(406,5,1,74,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411098156','28-09-2026','2026-09-28','R','20','N','Y','','N',35169.50,3165.25,3165.25,0.00,0.00,41500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(407,5,1,75,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411099199','30-09-2026','2026-09-30','R','20','N','Y','','N',217627.12,19586.44,19586.44,0.00,0.00,256800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(408,5,1,76,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100082','30-09-2026','2026-09-30','R','20','N','Y','','N',33474.58,3012.71,3012.71,0.00,0.00,39500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(409,5,1,77,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100091','30-09-2026','2026-09-30','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(410,5,1,78,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100094','30-09-2026','2026-09-30','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(411,5,1,79,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100104','30-09-2026','2026-09-30','R','20','N','Y','','N',48135.60,4332.20,4332.20,0.00,0.00,56800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(412,5,1,80,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100106','30-09-2026','2026-09-30','R','20','N','Y','','N',30084.74,2707.63,2707.63,0.00,0.00,35500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(413,5,1,81,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100109','30-09-2026','2026-09-30','R','20','N','Y','','N',54152.54,4873.73,4873.73,0.00,0.00,63900.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(414,5,1,82,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100112','30-09-2026','2026-09-30','R','20','N','Y','','N',35169.50,3165.25,3165.25,0.00,0.00,41500.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(415,5,1,83,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263411100114','30-09-2026','2026-09-30','R','20','N','Y','','N',35169.48,3165.26,3165.26,0.00,0.00,41500.00,'092026','10-10-2026','2026-10-24 16:50:04');
/*!40000 ALTER TABLE `gstr2b_b2b_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2b_cdnr_notes`
--

DROP TABLE IF EXISTS `gstr2b_cdnr_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2b_cdnr_notes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `import_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  `sno` int(11) DEFAULT 1,
  `ctin` varchar(20) NOT NULL,
  `trdnm` varchar(255) DEFAULT '',
  `ntnum` varchar(100) NOT NULL,
  `dt` varchar(30) DEFAULT NULL,
  `dt_norm` date DEFAULT NULL,
  `typ` varchar(20) DEFAULT 'C',
  `suptyp` varchar(20) DEFAULT 'R',
  `pos` varchar(20) DEFAULT '-',
  `rev` varchar(10) DEFAULT 'N',
  `itcavl` varchar(10) DEFAULT 'Y',
  `rsn` varchar(255) DEFAULT '',
  `ims_status` varchar(20) DEFAULT 'N',
  `txval` decimal(15,2) DEFAULT 0.00,
  `camt` decimal(15,2) DEFAULT 0.00,
  `samt` decimal(15,2) DEFAULT 0.00,
  `iamt` decimal(15,2) DEFAULT 0.00,
  `csamt` decimal(15,2) DEFAULT 0.00,
  `val` decimal(15,2) DEFAULT NULL,
  `supprd` varchar(20) DEFAULT NULL,
  `supfildt` varchar(30) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_2b_cdnr_import_id` (`import_id`),
  KEY `idx_2b_cdnr_company_id` (`company_id`),
  KEY `idx_2b_cdnr_ctin` (`ctin`),
  KEY `idx_2b_cdnr_ntnum` (`ntnum`),
  KEY `idx_2b_cdnr_dt_norm` (`dt_norm`),
  CONSTRAINT `fk_2b_cdnr_import` FOREIGN KEY (`import_id`) REFERENCES `gstr2b_imports` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1301 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2b_cdnr_notes`
--

LOCK TABLES `gstr2b_cdnr_notes` WRITE;
/*!40000 ALTER TABLE `gstr2b_cdnr_notes` DISABLE KEYS */;
INSERT INTO `gstr2b_cdnr_notes` VALUES
(1041,5,1,1,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074046','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1042,5,1,2,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074047','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1043,5,1,3,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074048','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1044,5,1,4,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074050','19-09-2026','2026-09-19','C','R','20','N','Y','','N',593.23,53.39,53.39,0.00,0.00,700.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1045,5,1,5,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074062','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1046,5,1,6,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074099','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1047,5,1,7,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074542','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1048,5,1,8,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074543','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1049,5,1,9,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074544','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1050,5,1,10,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074545','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1051,5,1,11,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074568','19-09-2026','2026-09-19','C','R','20','N','Y','','N',1271.19,114.41,114.41,0.00,0.00,1500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1052,5,1,12,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074569','19-09-2026','2026-09-19','C','R','20','N','Y','','N',847.46,76.27,76.27,0.00,0.00,1000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1053,5,1,13,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074598','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1054,5,1,14,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417074602','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1055,5,1,15,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417075039','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1056,5,1,16,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417075040','19-09-2026','2026-09-19','C','R','20','N','Y','','N',593.23,53.39,53.39,0.00,0.00,700.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1057,5,1,17,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417075041','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1058,5,1,18,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417075042','19-09-2026','2026-09-19','C','R','20','N','Y','','N',338.99,30.51,30.51,0.00,0.00,400.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1059,5,1,19,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076044','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1060,5,1,20,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076045','19-09-2026','2026-09-19','C','R','20','N','Y','','N',593.23,53.39,53.39,0.00,0.00,700.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1061,5,1,21,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076046','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1062,5,1,22,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076076','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1063,5,1,23,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076077','19-09-2026','2026-09-19','C','R','20','N','Y','','N',338.99,30.51,30.51,0.00,0.00,400.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1064,5,1,24,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076078','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1065,5,1,25,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076079','19-09-2026','2026-09-19','C','R','20','N','Y','','N',338.99,30.51,30.51,0.00,0.00,400.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1066,5,1,26,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076081','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1067,5,1,27,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076082','19-09-2026','2026-09-19','C','R','20','N','Y','','N',338.99,30.51,30.51,0.00,0.00,400.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1068,5,1,28,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076089','19-09-2026','2026-09-19','C','R','20','N','Y','','N',338.99,30.51,30.51,0.00,0.00,400.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1069,5,1,29,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076237','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1070,5,1,30,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417076259','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2542.38,228.81,228.81,0.00,0.00,3000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1071,5,1,31,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077437','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1072,5,1,32,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077466','19-09-2026','2026-09-19','C','R','20','N','Y','','N',1271.19,114.41,114.41,0.00,0.00,1500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1073,5,1,33,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077467','19-09-2026','2026-09-19','C','R','20','N','Y','','N',847.46,76.27,76.27,0.00,0.00,1000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1074,5,1,34,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077483','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1075,5,1,35,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077615','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2118.65,190.68,190.68,0.00,0.00,2500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1076,5,1,36,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077878','19-09-2026','2026-09-19','C','R','20','N','Y','','N',250.00,22.50,22.50,0.00,0.00,295.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1077,5,1,37,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077881','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1078,5,1,38,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077883','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1079,5,1,39,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077884','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1080,5,1,40,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077885','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1081,5,1,41,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077900','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1082,5,1,42,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417077903','19-09-2026','2026-09-19','C','R','20','N','Y','','N',593.23,53.39,53.39,0.00,0.00,700.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1083,5,1,43,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078529','19-09-2026','2026-09-19','C','R','20','N','Y','','N',46.62,4.20,4.20,0.00,0.00,55.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1084,5,1,44,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078692','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1085,5,1,45,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078694','19-09-2026','2026-09-19','C','R','20','N','Y','','N',593.23,53.39,53.39,0.00,0.00,700.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1086,5,1,46,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078696','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1087,5,1,47,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078697','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1088,5,1,48,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078698','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1089,5,1,49,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078699','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1090,5,1,50,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078700','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1091,5,1,51,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078701','19-09-2026','2026-09-19','C','R','20','N','Y','','N',508.48,45.76,45.76,0.00,0.00,600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1092,5,1,52,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078834','19-09-2026','2026-09-19','C','R','20','N','Y','','N',677.97,61.02,61.02,0.00,0.00,800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1093,5,1,53,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078835','19-09-2026','2026-09-19','C','R','20','N','Y','','N',2542.38,228.81,228.81,0.00,0.00,3000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1094,5,1,54,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417078838','19-09-2026','2026-09-19','C','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1095,5,1,55,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417079320','19-09-2026','2026-09-19','C','R','20','N','Y','','N',25932.21,2333.90,2333.90,0.00,0.00,30600.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1096,5,1,56,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417079560','19-09-2026','2026-09-19','C','R','20','N','Y','','N',21610.17,1944.92,1944.92,0.00,0.00,25500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1097,5,1,57,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080373','19-09-2026','2026-09-19','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1098,5,1,58,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080374','19-09-2026','2026-09-19','C','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1099,5,1,59,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080388','19-09-2026','2026-09-19','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1100,5,1,60,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080403','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1101,5,1,61,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080839','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1102,5,1,62,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080840','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1103,5,1,63,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080845','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1104,5,1,64,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080850','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1105,5,1,65,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080852','19-09-2026','2026-09-19','C','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1106,5,1,66,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080854','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1107,5,1,67,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080856','19-09-2026','2026-09-19','C','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1108,5,1,68,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080858','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1109,5,1,69,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080860','19-09-2026','2026-09-19','C','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1110,5,1,70,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417080888','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1111,5,1,71,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081417','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1112,5,1,72,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081443','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1113,5,1,73,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081495','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1114,5,1,74,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081519','19-09-2026','2026-09-19','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1115,5,1,75,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081810','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1116,5,1,76,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081811','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1117,5,1,77,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081812','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1118,5,1,78,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081813','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1119,5,1,79,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081817','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1120,5,1,80,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081818','19-09-2026','2026-09-19','C','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1121,5,1,81,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081819','19-09-2026','2026-09-19','C','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1122,5,1,82,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081820','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1123,5,1,83,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081821','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1124,5,1,84,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081855','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1125,5,1,85,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417081901','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1126,5,1,86,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417082128','19-09-2026','2026-09-19','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1127,5,1,87,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417082689','19-09-2026','2026-09-19','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1128,5,1,88,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417083424','19-09-2026','2026-09-19','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1129,5,1,89,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417083425','19-09-2026','2026-09-19','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1130,5,1,90,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417083426','19-09-2026','2026-09-19','C','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1131,5,1,91,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417083427','19-09-2026','2026-09-19','C','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1132,5,1,92,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417084298','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1133,5,1,93,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417084299','30-09-2026','2026-09-30','C','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1134,5,1,94,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417084450','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1135,5,1,95,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417084451','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1136,5,1,96,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085147','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1137,5,1,97,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085524','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1138,5,1,98,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085525','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1139,5,1,99,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085526','30-09-2026','2026-09-30','C','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1140,5,1,100,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085545','30-09-2026','2026-09-30','C','R','20','N','Y','','N',881.36,79.32,79.32,0.00,0.00,1040.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1141,5,1,101,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417085943','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1142,5,1,102,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087205','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1143,5,1,103,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087206','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1144,5,1,104,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087212','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1145,5,1,105,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087215','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1146,5,1,106,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087273','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1147,5,1,107,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087491','30-09-2026','2026-09-30','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1148,5,1,108,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087777','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1149,5,1,109,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417087889','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1150,5,1,110,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088000','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1151,5,1,111,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088001','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1152,5,1,112,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088003','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1153,5,1,113,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088004','30-09-2026','2026-09-30','C','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1154,5,1,114,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088172','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1155,5,1,115,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088173','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1156,5,1,116,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088427','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1157,5,1,117,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088428','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1158,5,1,118,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088429','30-09-2026','2026-09-30','C','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1159,5,1,119,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088431','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1160,5,1,120,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088433','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1161,5,1,121,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088434','30-09-2026','2026-09-30','C','R','20','N','Y','','N',1762.72,158.64,158.64,0.00,0.00,2080.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1162,5,1,122,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088435','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1163,5,1,123,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088436','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1164,5,1,124,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088437','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1165,5,1,125,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088438','30-09-2026','2026-09-30','C','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1166,5,1,126,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088439','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1167,5,1,127,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088441','30-09-2026','2026-09-30','C','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1168,5,1,128,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088442','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1169,5,1,129,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088443','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1170,5,1,130,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088444','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1171,5,1,131,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088957','30-09-2026','2026-09-30','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1172,5,1,132,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417088966','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1173,5,1,133,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090366','30-09-2026','2026-09-30','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1174,5,1,134,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090693','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1175,5,1,135,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090776','30-09-2026','2026-09-30','C','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1176,5,1,136,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090777','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1177,5,1,137,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090807','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1178,5,1,138,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417090809','30-09-2026','2026-09-30','C','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1179,5,1,139,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091394','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1180,5,1,140,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091395','30-09-2026','2026-09-30','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1181,5,1,141,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091396','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1182,5,1,142,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091398','30-09-2026','2026-09-30','C','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1183,5,1,143,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091403','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1184,5,1,144,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091404','30-09-2026','2026-09-30','C','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1185,5,1,145,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091406','30-09-2026','2026-09-30','C','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1186,5,1,146,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091407','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1187,5,1,147,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091431','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1188,5,1,148,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091785','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1189,5,1,149,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091869','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1190,5,1,150,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091870','30-09-2026','2026-09-30','C','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1191,5,1,151,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417091951','30-09-2026','2026-09-30','C','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1192,5,1,152,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417092124','30-09-2026','2026-09-30','C','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1193,5,1,153,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417092125','30-09-2026','2026-09-30','C','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1194,5,1,154,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417092126','30-09-2026','2026-09-30','C','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1195,5,1,155,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O53385','25-08-2026','2026-08-25','C','R','20','N','Y','','N',5491.53,494.24,494.24,0.00,0.00,6480.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1196,5,1,156,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O53388','25-08-2026','2026-08-25','C','R','20','N','Y','','N',5491.53,494.24,494.24,0.00,0.00,6480.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1197,5,1,157,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O53390','25-08-2026','2026-08-25','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1198,5,1,158,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O53392','25-08-2026','2026-08-25','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1199,5,1,159,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O53495','25-08-2026','2026-08-25','C','R','20','N','Y','','N',15254.24,1372.88,1372.88,0.00,0.00,18000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1200,5,1,160,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55607','25-08-2026','2026-08-25','C','R','20','N','Y','','N',5491.53,494.24,494.24,0.00,0.00,6480.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1201,5,1,161,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55608','25-08-2026','2026-08-25','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1202,5,1,162,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55609','25-08-2026','2026-08-25','C','R','20','N','Y','','N',9152.55,823.73,823.73,0.00,0.00,10800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1203,5,1,163,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55611','25-08-2026','2026-08-25','C','R','20','N','Y','','N',15254.24,1372.88,1372.88,0.00,0.00,18000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1204,5,1,164,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55635','25-08-2026','2026-08-25','C','R','20','N','Y','','N',15254.24,1372.88,1372.88,0.00,0.00,18000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1205,5,1,165,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55686','25-08-2026','2026-08-25','C','R','20','N','Y','','N',9152.55,823.73,823.73,0.00,0.00,10800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1206,5,1,166,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O55687','25-08-2026','2026-08-25','C','R','20','N','Y','','N',9152.55,823.73,823.73,0.00,0.00,10800.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1207,5,1,167,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O56290','25-08-2026','2026-08-25','C','R','20','N','Y','','N',4271.19,384.41,384.41,0.00,0.00,5040.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1208,5,1,168,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O56292','25-08-2026','2026-08-25','C','R','20','N','Y','','N',4881.36,439.32,439.32,0.00,0.00,5760.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1209,5,1,169,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O58471','31-08-2026','2026-08-31','C','R','20','N','Y','','N',15254.24,1372.88,1372.88,0.00,0.00,18000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1210,5,1,170,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O58627','31-08-2026','2026-08-31','C','R','20','N','Y','','N',15254.24,1372.88,1372.88,0.00,0.00,18000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1211,5,1,171,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64457','31-08-2026','2026-08-31','C','R','20','N','Y','','N',335.60,30.20,30.20,0.00,0.00,396.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1212,5,1,172,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64620','31-08-2026','2026-08-31','C','R','20','N','Y','','N',4881.36,439.32,439.32,0.00,0.00,5760.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1213,5,1,173,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64622','31-08-2026','2026-08-31','C','R','20','N','Y','','N',4271.19,384.41,384.41,0.00,0.00,5040.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1214,5,1,174,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64624','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1215,5,1,175,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64625','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1216,5,1,176,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64626','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1217,5,1,177,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64627','31-08-2026','2026-08-31','C','R','20','N','Y','','N',4881.36,439.32,439.32,0.00,0.00,5760.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1218,5,1,178,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64628','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3050.85,274.58,274.58,0.00,0.00,3600.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1219,5,1,179,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64629','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3661.02,329.49,329.49,0.00,0.00,4320.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1220,5,1,180,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64762','31-08-2026','2026-08-31','C','R','20','N','Y','','N',4881.36,439.32,439.32,0.00,0.00,5760.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1221,5,1,181,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64763','31-08-2026','2026-08-31','C','R','20','N','Y','','N',18305.09,1647.46,1647.46,0.00,0.00,21600.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1222,5,1,182,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263417O64766','31-08-2026','2026-08-31','C','R','20','N','Y','','N',3050.85,274.58,274.58,0.00,0.00,3600.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1223,5,1,183,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031884','28-09-2026','2026-09-28','D','R','20','N','Y','','N',423.73,38.14,38.14,0.00,0.00,500.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1224,5,1,184,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031885','28-09-2026','2026-09-28','D','R','20','N','Y','','N',84.75,7.63,7.63,0.00,0.00,100.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1225,5,1,185,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031886','28-09-2026','2026-09-28','D','R','20','N','Y','','N',118.64,10.68,10.68,0.00,0.00,140.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1226,5,1,186,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031887','28-09-2026','2026-09-28','D','R','20','N','Y','','N',101.69,9.15,9.15,0.00,0.00,119.99,'092026','10-10-2026','2026-10-24 16:50:04'),
(1227,5,1,187,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031888','28-09-2026','2026-09-28','D','R','20','N','Y','','N',67.80,6.10,6.10,0.00,0.00,80.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1228,5,1,188,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031889','28-09-2026','2026-09-28','D','R','20','N','Y','','N',84.75,7.63,7.63,0.00,0.00,100.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1229,5,1,189,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031890','28-09-2026','2026-09-28','D','R','20','N','Y','','N',118.64,10.68,10.68,0.00,0.00,140.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1230,5,1,190,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031891','28-09-2026','2026-09-28','D','R','20','N','Y','','N',84.75,7.63,7.63,0.00,0.00,100.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1231,5,1,191,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031892','28-09-2026','2026-09-28','D','R','20','N','Y','','N',101.69,9.15,9.15,0.00,0.00,119.99,'092026','10-10-2026','2026-10-24 16:50:04'),
(1232,5,1,192,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031893','28-09-2026','2026-09-28','D','R','20','N','Y','','N',67.80,6.10,6.10,0.00,0.00,80.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1233,5,1,193,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031894','28-09-2026','2026-09-28','D','R','20','N','Y','','N',101.69,9.15,9.15,0.00,0.00,119.99,'092026','10-10-2026','2026-10-24 16:50:04'),
(1234,5,1,194,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031895','28-09-2026','2026-09-28','D','R','20','N','Y','','N',67.80,6.10,6.10,0.00,0.00,80.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1235,5,1,195,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031896','28-09-2026','2026-09-28','D','R','20','N','Y','','N',101.69,9.15,9.15,0.00,0.00,119.99,'092026','10-10-2026','2026-10-24 16:50:04'),
(1236,5,1,196,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031897','28-09-2026','2026-09-28','D','R','20','N','Y','','N',67.80,6.10,6.10,0.00,0.00,80.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1237,5,1,197,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418031898','28-09-2026','2026-09-28','D','R','20','N','Y','','N',67.80,6.10,6.10,0.00,0.00,80.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1238,5,1,198,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418033478','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1239,5,1,199,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418033479','30-09-2026','2026-09-30','D','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1240,5,1,200,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418033630','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1241,5,1,201,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418033631','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1242,5,1,202,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418034327','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1243,5,1,203,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418034704','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1244,5,1,204,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418034705','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1245,5,1,205,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418034706','30-09-2026','2026-09-30','D','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1246,5,1,206,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418034725','30-09-2026','2026-09-30','D','R','20','N','Y','','N',881.36,79.32,79.32,0.00,0.00,1040.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1247,5,1,207,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418035123','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1248,5,1,208,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036385','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1249,5,1,209,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036386','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1250,5,1,210,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036392','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1251,5,1,211,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036395','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1252,5,1,212,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036453','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1253,5,1,213,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036671','30-09-2026','2026-09-30','D','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1254,5,1,214,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418036957','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1255,5,1,215,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037069','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1256,5,1,216,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037180','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1257,5,1,217,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037181','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1258,5,1,218,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037183','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1259,5,1,219,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037184','30-09-2026','2026-09-30','D','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1260,5,1,220,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037352','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1261,5,1,221,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037353','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1262,5,1,222,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037607','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1263,5,1,223,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037608','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1264,5,1,224,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037609','30-09-2026','2026-09-30','D','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1265,5,1,225,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037611','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1266,5,1,226,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037613','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1267,5,1,227,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037614','30-09-2026','2026-09-30','D','R','20','N','Y','','N',1762.72,158.64,158.64,0.00,0.00,2080.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1268,5,1,228,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037615','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1269,5,1,229,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037616','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1270,5,1,230,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037617','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1271,5,1,231,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037618','30-09-2026','2026-09-30','D','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1272,5,1,232,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037619','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1273,5,1,233,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037621','30-09-2026','2026-09-30','D','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1274,5,1,234,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037622','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1275,5,1,235,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037623','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1276,5,1,236,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418037624','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1277,5,1,237,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418038137','30-09-2026','2026-09-30','D','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1278,5,1,238,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418038146','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1279,5,1,239,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039546','30-09-2026','2026-09-30','D','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1280,5,1,240,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039873','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1281,5,1,241,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039956','30-09-2026','2026-09-30','D','R','20','N','Y','','N',17627.12,1586.44,1586.44,0.00,0.00,20800.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1282,5,1,242,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039957','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1283,5,1,243,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039987','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1284,5,1,244,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418039989','30-09-2026','2026-09-30','D','R','20','N','Y','','N',26440.68,2379.66,2379.66,0.00,0.00,31200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1285,5,1,245,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040574','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1286,5,1,246,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040575','30-09-2026','2026-09-30','D','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1287,5,1,247,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040576','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1288,5,1,248,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040578','30-09-2026','2026-09-30','D','R','20','N','Y','','N',3525.43,317.29,317.29,0.00,0.00,4160.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1289,5,1,249,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040583','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1290,5,1,250,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040584','30-09-2026','2026-09-30','D','R','20','N','Y','','N',6169.50,555.26,555.26,0.00,0.00,7280.02,'092026','10-10-2026','2026-10-24 16:50:04'),
(1291,5,1,251,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040586','30-09-2026','2026-09-30','D','R','20','N','Y','','N',8813.56,793.22,793.22,0.00,0.00,10400.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1292,5,1,252,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040587','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7050.85,634.58,634.58,0.00,0.00,8320.01,'092026','10-10-2026','2026-10-24 16:50:04'),
(1293,5,1,253,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040611','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1294,5,1,254,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418040965','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1295,5,1,255,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041049','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1296,5,1,256,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041050','30-09-2026','2026-09-30','D','R','20','N','Y','','N',13220.34,1189.83,1189.83,0.00,0.00,15600.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1297,5,1,257,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041131','30-09-2026','2026-09-30','D','R','20','N','Y','','N',22033.90,1983.05,1983.05,0.00,0.00,26000.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1298,5,1,258,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041304','30-09-2026','2026-09-30','D','R','20','N','Y','','N',4406.78,396.61,396.61,0.00,0.00,5200.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1299,5,1,259,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041305','30-09-2026','2026-09-30','D','R','20','N','Y','','N',5288.14,475.93,475.93,0.00,0.00,6240.00,'092026','10-10-2026','2026-10-24 16:50:04'),
(1300,5,1,260,'20AAACL4159L1ZM','NUVOCO VISTAS CORPORATION LIMITED','263418041306','30-09-2026','2026-09-30','D','R','20','N','Y','','N',7932.21,713.90,713.90,0.00,0.00,9360.01,'092026','10-10-2026','2026-10-24 16:50:04');
/*!40000 ALTER TABLE `gstr2b_cdnr_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `gstr2b_imports`
--

DROP TABLE IF EXISTS `gstr2b_imports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `gstr2b_imports` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) DEFAULT 'company',
  `owner_id` int(11) DEFAULT NULL,
  `gstin` varchar(20) DEFAULT '',
  `return_period` varchar(20) NOT NULL,
  `financial_year` varchar(20) DEFAULT NULL,
  `gen_dt` date DEFAULT NULL,
  `version` varchar(20) DEFAULT '1.0',
  `chksum` varchar(255) DEFAULT NULL,
  `file_name` varchar(255) NOT NULL,
  `file_size_bytes` bigint(20) DEFAULT 0,
  `total_b2b_taxable` decimal(15,2) DEFAULT 0.00,
  `total_b2b_tax` decimal(15,2) DEFAULT 0.00,
  `total_b2b_val` decimal(15,2) DEFAULT 0.00,
  `total_cdnr_taxable` decimal(15,2) DEFAULT 0.00,
  `total_cdnr_tax` decimal(15,2) DEFAULT 0.00,
  `total_cdnr_val` decimal(15,2) DEFAULT 0.00,
  `b2b_count` int(11) DEFAULT 0,
  `cdnr_count` int(11) DEFAULT 0,
  `itc_available_tax` decimal(15,2) DEFAULT 0.00,
  `raw_json` longtext DEFAULT NULL,
  `imported_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_gstr2b_company` (`company_id`),
  KEY `idx_gstr2b_period` (`return_period`),
  KEY `idx_gstr2b_gstin` (`gstin`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gstr2b_imports`
--

LOCK TABLES `gstr2b_imports` WRITE;
/*!40000 ALTER TABLE `gstr2b_imports` DISABLE KEYS */;
INSERT INTO `gstr2b_imports` VALUES
(5,1,'company',NULL,'20ACKPK7923N1ZC','092026','2026-27','2026-10-14','1.0','0208f03c4ee1b705b4a4bf3c865658e91cd14ce3af4d07490e2a4cef82f201e1','returns_R2B_20ACKPK7923N1ZC_092026.json',242139,8315424.66,1496776.34,9812201.00,2222124.59,399982.42,2622107.01,83,260,1896758.76,NULL,'2026-10-24 16:50:04','2026-10-24 16:50:04','2026-10-24 16:50:04');
/*!40000 ALTER TABLE `gstr2b_imports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `investments`
--

DROP TABLE IF EXISTS `investments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `investments` (
  `id` int(11) NOT NULL,
  `employee_id` varchar(50) NOT NULL,
  `section` enum('80C','80D','80E','80G','80TTA','80TTB','ELSS','NPS') NOT NULL,
  `investment_type` varchar(100) NOT NULL,
  `institute_name` varchar(255) NOT NULL,
  `policy_number` varchar(100) DEFAULT NULL,
  `amount` decimal(15,2) NOT NULL,
  `date_of_investment` date NOT NULL,
  `maturity_date` date DEFAULT NULL,
  `interest_rate` decimal(5,2) DEFAULT NULL,
  `tax_benefit` decimal(15,2) NOT NULL,
  `financial_year` varchar(10) NOT NULL,
  `status` enum('active','matured','surrendered') NOT NULL DEFAULT 'active',
  `documents` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `created_date` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `investments`
--

LOCK TABLES `investments` WRITE;
/*!40000 ALTER TABLE `investments` DISABLE KEYS */;
/*!40000 ALTER TABLE `investments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `items`
--

DROP TABLE IF EXISTS `items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `hsnCode` varchar(20) DEFAULT NULL,
  `gstRate` decimal(5,2) DEFAULT NULL,
  `unit` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `items`
--

LOCK TABLES `items` WRITE;
/*!40000 ALTER TABLE `items` DISABLE KEYS */;
/*!40000 ALTER TABLE `items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `itr_policies`
--

DROP TABLE IF EXISTS `itr_policies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `itr_policies` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `itr_statement_id` int(11) DEFAULT NULL,
  `policy_date` date DEFAULT NULL,
  `policy_no` varchar(50) DEFAULT NULL,
  `remark` varchar(100) DEFAULT NULL,
  `value` decimal(15,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `itr_policies`
--

LOCK TABLES `itr_policies` WRITE;
/*!40000 ALTER TABLE `itr_policies` DISABLE KEYS */;
/*!40000 ALTER TABLE `itr_policies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `itr_statements`
--

DROP TABLE IF EXISTS `itr_statements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `itr_statements` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `employee_id` varchar(50) NOT NULL,
  `company_id` int(11) NOT NULL,
  `assessee_name` varchar(100) DEFAULT NULL,
  `father_name` varchar(100) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `pan` varchar(10) DEFAULT NULL,
  `aadhar` varchar(12) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `assessment_year` varchar(10) DEFAULT NULL,
  `financial_year` varchar(10) DEFAULT NULL,
  `salary_income` decimal(15,2) DEFAULT 0.00,
  `section17_income` decimal(15,2) DEFAULT 0.00,
  `deduction16` decimal(15,2) DEFAULT 0.00,
  `business_net_profit` decimal(15,2) DEFAULT 0.00,
  `business_type` varchar(100) DEFAULT NULL,
  `gross_turnover` decimal(15,2) DEFAULT 0.00,
  `section44ad` tinyint(1) DEFAULT 0,
  `section44ab` tinyint(1) DEFAULT 0,
  `house_annual_value` decimal(15,2) DEFAULT 0.00,
  `house_tenant1_name` varchar(100) DEFAULT NULL,
  `house_tenant1_address` text DEFAULT NULL,
  `house_tenant1_pan` varchar(10) DEFAULT NULL,
  `house_tenant2_name` varchar(100) DEFAULT NULL,
  `house_tenant2_address` text DEFAULT NULL,
  `house_tenant2_pan` varchar(10) DEFAULT NULL,
  `house_deduction30` decimal(15,2) DEFAULT 0.00,
  `capital_sale` decimal(15,2) DEFAULT 0.00,
  `capital_sale_date` date DEFAULT NULL,
  `capital_purchase_cost` decimal(15,2) DEFAULT 0.00,
  `capital_purchase_index` decimal(15,2) DEFAULT 0.00,
  `capital_improvement1_cost` decimal(15,2) DEFAULT 0.00,
  `capital_improvement1_index` decimal(15,2) DEFAULT 0.00,
  `capital_improvement2_cost` decimal(15,2) DEFAULT 0.00,
  `capital_improvement2_index` decimal(15,2) DEFAULT 0.00,
  `capital_improvement3_cost` decimal(15,2) DEFAULT 0.00,
  `capital_improvement3_index` decimal(15,2) DEFAULT 0.00,
  `agri_income` decimal(15,2) DEFAULT 0.00,
  `saving_interest_80tta` decimal(15,2) DEFAULT 0.00,
  `fd_interest_jhgrb` decimal(15,2) DEFAULT 0.00,
  `fd_interest_sbi` decimal(15,2) DEFAULT 0.00,
  `fd_interest_sahara` decimal(15,2) DEFAULT 0.00,
  `tuition_fee` decimal(15,2) DEFAULT 0.00,
  `life_insurance_premium` decimal(15,2) DEFAULT 0.00,
  `tuition_fee_1st2nd_child` decimal(15,2) DEFAULT 0.00,
  `tds_deducted` decimal(15,2) DEFAULT 0.00,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `itr_statements`
--

LOCK TABLES `itr_statements` WRITE;
/*!40000 ALTER TABLE `itr_statements` DISABLE KEYS */;
/*!40000 ALTER TABLE `itr_statements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `itr_tax_payments`
--

DROP TABLE IF EXISTS `itr_tax_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `itr_tax_payments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `itr_statement_id` int(11) DEFAULT NULL,
  `payment_date` date DEFAULT NULL,
  `cheque_no` varchar(50) DEFAULT NULL,
  `bsr_code` varchar(10) DEFAULT NULL,
  `bank_name` varchar(100) DEFAULT NULL,
  `amount` decimal(15,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `itr_tax_payments`
--

LOCK TABLES `itr_tax_payments` WRITE;
/*!40000 ALTER TABLE `itr_tax_payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `itr_tax_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ledger_groups`
--

DROP TABLE IF EXISTS `ledger_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ledger_groups` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `type` varchar(50) DEFAULT NULL,
  `parent` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `alias` varchar(100) DEFAULT NULL,
  `nature` enum('Assets','Liabilities','Income','Expenses') DEFAULT NULL,
  `behavesLikeSubLedger` tinyint(1) DEFAULT 0,
  `nettBalancesForReporting` tinyint(1) DEFAULT 1,
  `usedForCalculation` tinyint(1) DEFAULT 0,
  `allocationMethod` varchar(50) DEFAULT NULL,
  `setAlterHSNSAC` tinyint(1) DEFAULT 0,
  `hsnSacClassificationId` varchar(50) DEFAULT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `setAlterGST` tinyint(1) DEFAULT 0,
  `gstClassificationId` varchar(50) DEFAULT NULL,
  `typeOfSupply` enum('Goods','Services') DEFAULT NULL,
  `taxability` enum('Taxable','Exempt','Nil-rated') DEFAULT NULL,
  `integratedTaxRate` decimal(5,2) DEFAULT NULL,
  `cess` decimal(5,2) DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ledger_groups`
--

LOCK TABLES `ledger_groups` WRITE;
/*!40000 ALTER TABLE `ledger_groups` DISABLE KEYS */;
INSERT INTO `ledger_groups` VALUES
(1,'B2B',NULL,-110,'2026-05-01 07:30:27',NULL,'Assets',0,0,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,1,'employee',1),
(35,'First',NULL,-15,'2026-11-25 15:58:53',NULL,'Expenses',0,1,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,0,'admin',0),
(36,'First',NULL,-15,'2026-11-25 15:58:53',NULL,'Expenses',0,1,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,46,'employee',0),
(37,'First',NULL,-15,'2026-11-25 15:58:53',NULL,'Expenses',0,1,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,1,'employee',0),
(38,'First',NULL,-15,'2026-11-25 15:58:53',NULL,'Expenses',0,1,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,20,'employee',0),
(39,'First',NULL,-15,'2026-11-25 15:58:53',NULL,'Expenses',0,1,0,NULL,0,NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,47,'employee',0);
/*!40000 ALTER TABLE `ledger_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ledgers`
--

DROP TABLE IF EXISTS `ledgers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `ledgers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `group_id` int(11) NOT NULL,
  `opening_balance` decimal(15,2) DEFAULT 0.00,
  `balance_type` enum('debit','credit') DEFAULT 'debit',
  `address` text DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `gst_number` varchar(15) DEFAULT NULL,
  `pan_number` varchar(10) DEFAULT NULL,
  `tan_number` varchar(50) DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `closing_balance` decimal(15,2) DEFAULT 0.00,
  `state` varchar(100) DEFAULT '',
  `district` varchar(100) DEFAULT '',
  `pin_code` varchar(20) DEFAULT '',
  `depreciation_rate` decimal(5,2) DEFAULT NULL,
  `percentage` decimal(10,2) DEFAULT NULL,
  `profit_ratio` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=266 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ledgers`
--

LOCK TABLES `ledgers` WRITE;
/*!40000 ALTER TABLE `ledgers` DISABLE KEYS */;
INSERT INTO `ledgers` VALUES
(8,'AMAN KUMAR',-16,0.00,'debit','Ranchi Jharkhand Indian\n\n','aman@gmail.com','1234567890','20ARDPM5490Q2ZD','ABCDE1234F','','2026-05-01 07:16:23',1,'employee',1,0.00,'Jharkhand(20)','Palamu','822124',NULL,NULL,NULL),
(9,'Sohna Kumar',-110,1000.00,'credit','','','','','','','2026-05-01 07:16:51',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(10,'28% intra state purchase',37,0.00,'debit','','','','','','','2026-05-02 07:40:34',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(18,'Rebate & Discount ',-11,0.00,'debit','','','','','','','2026-05-16 11:38:57',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(19,'Tds 1%',-19,0.00,'debit','','','','','','','2026-05-16 11:57:24',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(20,'Ayush',-103,0.00,'debit','','','','20BDAPP6208H2ZY','','','2026-05-18 11:18:49',1,'employee',1,0.00,'Odisha(21)','','',NULL,NULL,NULL),
(21,'HDFC Bank',-113,0.00,'debit','','','','','','','2026-05-19 06:38:32',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(23,'Discount to Customer 1%',-10,0.00,'debit','','','','','','','2026-05-19 11:18:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(24,'B2B',1,0.00,'debit','','','','','','','2026-05-20 06:12:26',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(25,'19AAACL4159L1ZM',-109,0.00,'credit','','','','19AAACL4159L1ZM','','','2026-05-20 07:14:41',1,'employee',1,0.00,'West Bengal(19)','','',NULL,NULL,NULL),
(26,'Sbi',-113,0.00,'debit','','','','','','','2026-05-21 06:45:58',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(27,'acc limited',-109,0.00,'debit','','','','','','','2026-05-21 06:46:51',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(28,'ARVIND KUMAR PANDEY',-110,0.00,'debit','','','','','','','2026-05-21 07:25:17',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(29,'SUSPENSE',-113,0.00,'debit','','','','','','','2026-05-21 10:13:26',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(30,'19AAACL4159L1Z5',-109,0.00,'credit','','','','19AAACL4159L1Z5','','','2026-05-23 06:24:52',1,'employee',1,0.00,'West Bengal(19)','','',NULL,NULL,NULL),
(32,'cash a/c',-112,0.00,'debit','','','','','','','2026-05-23 10:53:52',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(37,'20AABCM4621M1ZR',-109,0.00,'credit','','','','20AABCM4621M1ZR','','','2026-06-12 08:01:27',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(38,'20ADAPT1906B1ZD',-109,0.00,'credit','','','','20ADAPT1906B1ZD','','','2026-06-12 09:46:32',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(39,'Discount to Customer',-10,0.00,'debit','','','','','','','2026-06-13 06:37:50',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(42,'20AAACL4159L1ZD',-110,0.00,'debit','','','','20AAACL4159L1ZD','','','2026-06-15 04:35:53',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(44,'Stock-in-Hand',-108,0.00,'debit','','','','','','','2026-06-15 11:32:24',1,'employee',1,4545.00,'','','',NULL,NULL,NULL),
(49,'MONGIA STEEL LIMITED',-109,0.00,'credit','BURHIADIH, TUNDI ROAD GIRIDIH','','','20AABCM4621M1ZR','AABCM4621M','','2026-06-17 06:34:41',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(51,'Asian Paints Ltd-15F4 Jinwani Ispat Private Limited',-109,0.00,'credit','Vill: Tilebani, Tundi Road., Po & Ps: Govindpur, Dist: Dhanbad','','','20AAAACA3622K1Z','AAAACA3622','','2026-06-22 08:21:56',1,'employee',1,0.00,'Jharkhand(20)','','828109',NULL,NULL,NULL),
(53,'Asian Paints Limited',-109,0.00,'credit','Jinwani Ispat Private Limited, Vill Tilibani, Tundi Road, Po & Ps: Govindpur, Dist: Dhanbad, 828109','','','20AAACA3622K1Z9','AAACA3622K','','2026-06-23 10:38:24',1,'employee',1,0.00,'Jharkhand(20)','','828109',NULL,NULL,NULL),
(54,'axis bank',-113,0.00,'debit','','','','','','','2026-06-24 05:36:05',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(59,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-06-25 07:19:05',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(60,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-06-25 07:19:05',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(63,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-07 09:58:52',2,'employee',0,0.00,'','','',NULL,NULL,NULL),
(65,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:20:16',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(66,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:20:16',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(67,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:20:35',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(68,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:20:35',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(69,'18% Intra State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:20:52',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(71,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:21:03',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(72,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:21:03',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(74,'18%Igst',-103,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:21:14',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(76,'9%Cgst',-103,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:21:29',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(78,'9%Sgst',-103,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-13 05:21:38',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(79,'Gst payable',-6,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-18 04:54:56',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(80,'Gst payable',-6,45445450.00,'debit','','','','','','','2026-07-18 04:54:56',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(81,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-18 04:55:22',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(82,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-07-18 04:55:22',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(84,'5% IGST',-115,0.00,'debit','','','','','','','2026-08-17 09:40:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(85,'2.5%cgst',-115,0.00,'debit','','','','','','','2026-08-17 09:40:41',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(86,'2.5%sgst',-115,0.00,'debit','','','','','','','2026-08-17 09:40:56',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(87,'5% Inter State Purchase',-15,0.00,'debit','','','','','','','2026-08-17 09:41:47',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(97,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(98,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(99,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(100,'18% Intra State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(101,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(102,'Gst payable',-6,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(103,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-08-25 16:20:30',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(105,'sdfsdfsdf',-9,0.00,'debit','','','','','','','2026-09-28 18:03:34',1,'employee',1,400.00,'','','',NULL,NULL,NULL),
(106,'Depreciation A/c',-10,0.00,'debit','','','','','','','2026-09-30 15:48:56',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(107,'Furniture',-9,0.00,'debit','','','','','','','2026-09-30 15:49:27',1,'employee',1,200.00,'','','',15.00,NULL,NULL),
(108,'TEST PARTY CORP',1,0.00,'credit',NULL,NULL,NULL,NULL,NULL,'','2026-10-03 17:12:06',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(109,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(110,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(111,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(112,'18% Intra State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(113,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(114,'Gst payable',-6,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(115,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-08 16:27:13',4,'employee',4,0.00,'','','',NULL,NULL,NULL),
(117,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-11 06:22:25',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(118,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-11 06:22:25',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(119,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-11 06:22:25',3,'employee',0,0.00,'','','',NULL,NULL,NULL),
(120,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-11 06:22:25',4,'employee',0,0.00,'','','',NULL,NULL,NULL),
(121,'Stock 18% Goods',-108,34340.00,'debit','','','','','','','2026-10-15 16:02:15',1,'employee',1,500.00,'','','',NULL,NULL,NULL),
(123,'NUVOCO VISTAS CORP L',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(124,'SATENDER PAL CHHABRA',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(125,'Int.Coll',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(126,'SADANAND',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(127,'MANOHAR SINGH',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(128,'SASWAT MULTICOM',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(129,'KESHAV TRADERS',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(130,'M S KRISHI TRADERS',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(131,'R K CONSTRUCTIONS',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(132,'NUVOCO VISTES CORP L',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(133,'P.K TRADERS',-109,0.00,'credit','','','','','','','2026-10-22 11:10:11',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(134,'YADAV CEMENT HOUSE',-110,0.00,'debit','','','','20BBRPY6641L1ZZ','','','2026-10-23 04:12:30',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(138,'NARENDRA KUMAR CHOUDHARY',-110,0.00,'debit','','','','20BIQPC7250K1ZA','','','2026-10-23 04:12:30',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(142,'Indian Reliable Company',-110,0.00,'debit','','','','20AENPA4590E1ZX','','','2026-10-23 04:12:30',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(152,'Krishi Traders',-110,0.00,'debit','','','','20ASBPK5247Q1ZL','','','2026-10-23 04:12:30',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(156,'GANESH TRADERS 25',-110,0.00,'debit','','','','20GNEPP3054E1ZD','','','2026-10-23 04:12:30',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(161,'Ganesh Yadav',-110,0.00,'debit','','','','20AAMFG4048A1Z0','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(164,'Barkati Traders',-110,0.00,'debit','','','','20ADKPI7060H1ZT','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(175,'P K Traders',-110,0.00,'debit','','','','20QRZPK8433D1Z8','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(186,'Pankaj Kumar Barnwal',-110,0.00,'debit','','','','20CTWPB5206L1ZO','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(218,'Randhir Kumar',-110,0.00,'debit','','','','20GISPK1415H1ZF','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(219,'Randhir Kumar Gawa -1zw',-110,0.00,'debit','','','','20awepk3472g1zw','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(220,'SANTOSH MODI PANCHRUKHI',-110,0.00,'debit','','','','20AXJPM5505A1Z5','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(221,'Swastik Sales',-110,0.00,'debit','','','','20ATSPD7322B1Z8','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(224,'Sony Devi',-110,0.00,'debit','','','','20iwcpd8294p1z0','','','2026-10-23 04:12:31',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(226,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(227,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(228,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(229,'18% Intra State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(230,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(231,'Gst payable',-6,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(232,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(233,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-28 17:11:29',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(234,'Admin data',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(235,'18% Inter State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(236,'18% Inter State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(237,'18% Intra State Purchase',-15,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(238,'18% Intra State Sales',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(239,'Gst payable',-6,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(240,'Non-GST',-16,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(241,'3%IGST',-116,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-10-30 17:07:08',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(242,'Apnotax',-110,0.00,'debit','','','','20AAACL4159L1ZE','','','2026-10-30 17:12:52',47,'employee',109,0.00,'','','',NULL,NULL,NULL),
(243,'1.5% Cgst',-117,0.00,'debit','','','','','','','2026-10-30 17:15:32',47,'employee',109,0.00,'','','',NULL,NULL,NULL),
(244,'1.5% Sgst',-118,0.00,'debit','','','','','','','2026-10-30 17:15:52',47,'employee',109,0.00,'','','',NULL,NULL,NULL),
(247,'Apnat 20AAACL4159L1ZE',13,0.00,'debit',NULL,NULL,NULL,'20AAACL4159L1ZE',NULL,'','2026-10-30 18:28:52',47,'user',1,0.00,'','','',NULL,NULL,NULL),
(249,'Mp_Traders (20ABCDE1234F1Z5)',14,0.00,'credit','Ranchi',NULL,NULL,'20ABCDE1234F1Z5',NULL,'','2026-10-30 18:32:05',1,'employee',1,0.00,'Jharkhand(20)','','',NULL,NULL,NULL),
(252,'werwe',-9,0.00,'debit','','','','','','','2026-11-01 03:15:01',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(253,'aaa',1,0.00,'debit','','','','','','','2026-11-21 05:29:42',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(254,'zzz',35,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-11-25 15:59:05',0,'admin',0,0.00,'','','',NULL,NULL,NULL),
(255,'zzz',36,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-11-25 15:59:05',46,'employee',0,0.00,'','','',NULL,NULL,NULL),
(256,'18% Intra State Sales',37,0.00,'debit','','','','','','','2026-11-25 15:59:05',1,'employee',0,0.00,'','','',NULL,NULL,NULL),
(257,'zzz',38,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-11-25 15:59:05',20,'employee',0,0.00,'','','',NULL,NULL,NULL),
(258,'zzz',39,0.00,'debit',NULL,NULL,NULL,NULL,NULL,'','2026-11-25 15:59:05',47,'employee',0,0.00,'','','',NULL,NULL,NULL),
(259,'18% Intra State Purchase',-15,0.00,'debit','','','','','','','2026-11-27 14:55:14',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(260,'5% Intra state Purchase',-15,0.00,'debit','','','','','','','2026-11-27 14:59:10',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(261,'Tcs Reveivabel',-102,0.00,'debit','','','','','','','2026-11-28 04:18:01',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(262,'Tds Reveivabel',-102,0.00,'debit','','','','','','','2026-11-28 04:18:21',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(263,'abc',-4,0.00,'debit','','','','','','','2026-12-04 17:12:56',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(264,'profit & loss',-18,0.00,'debit','','','','','','','2026-12-04 17:30:18',1,'employee',1,0.00,'','','',NULL,NULL,NULL),
(265,'Paramjeet kaur capital A/c',-4,0.00,'debit','','','','','','','2026-12-04 17:30:56',1,'employee',1,0.00,'','','',NULL,NULL,NULL);
/*!40000 ALTER TABLE `ledgers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` varchar(255) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `company_id` int(11) DEFAULT NULL,
  `plan_id` int(11) DEFAULT NULL,
  `coupon_id` int(11) DEFAULT NULL,
  `amount` decimal(15,2) NOT NULL,
  `currency` varchar(10) DEFAULT 'INR',
  `status` varchar(50) DEFAULT 'created',
  `payment_gateway` varchar(50) DEFAULT NULL,
  `razorpay_order_id` varchar(255) DEFAULT NULL,
  `razorpay_payment_id` varchar(255) DEFAULT NULL,
  `response_json` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `discount_amount` decimal(10,2) DEFAULT 0.00,
  `final_amount` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `razorpay_order_id` (`razorpay_order_id`),
  KEY `razorpay_payment_id` (`razorpay_payment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `physical_stock_entries`
--

DROP TABLE IF EXISTS `physical_stock_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `physical_stock_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `physical_voucher_id` int(11) NOT NULL,
  `stock_item_id` int(11) NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `godown_id` int(11) DEFAULT NULL,
  `godown_name` varchar(120) DEFAULT NULL,
  `batch_no` varchar(120) DEFAULT NULL,
  `book_qty` decimal(14,3) DEFAULT 0.000,
  `physical_qty` decimal(14,3) DEFAULT 0.000,
  `variance_qty` decimal(14,3) DEFAULT 0.000,
  `rate` decimal(14,2) DEFAULT 0.00,
  `variance_value` decimal(14,2) DEFAULT 0.00,
  `status` varchar(32) NOT NULL DEFAULT 'matched',
  `reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_psv_id` (`physical_voucher_id`),
  KEY `idx_psv_item` (`stock_item_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `physical_stock_entries`
--

LOCK TABLES `physical_stock_entries` WRITE;
/*!40000 ALTER TABLE `physical_stock_entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `physical_stock_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `physical_stock_vouchers`
--

DROP TABLE IF EXISTS `physical_stock_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `physical_stock_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_number` varchar(64) NOT NULL,
  `voucher_date` date NOT NULL,
  `godown_id` int(11) DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `total_items` int(11) DEFAULT 0,
  `matched_items` int(11) DEFAULT 0,
  `shortage_items` int(11) DEFAULT 0,
  `excess_items` int(11) DEFAULT 0,
  `total_book_qty` decimal(14,3) DEFAULT 0.000,
  `total_physical_qty` decimal(14,3) DEFAULT 0.000,
  `net_variance_qty` decimal(14,3) DEFAULT 0.000,
  `net_variance_value` decimal(14,2) DEFAULT 0.00,
  `stock_journal_voucher_id` int(11) DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `physical_stock_vouchers`
--

LOCK TABLES `physical_stock_vouchers` WRITE;
/*!40000 ALTER TABLE `physical_stock_vouchers` DISABLE KEYS */;
/*!40000 ALTER TABLE `physical_stock_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_history`
--

DROP TABLE IF EXISTS `purchase_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_history` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `itemName` varchar(255) DEFAULT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `batchNumber` varchar(255) DEFAULT NULL,
  `purchaseQuantity` int(11) DEFAULT NULL,
  `purchaseDate` date DEFAULT NULL,
  `companyId` varchar(100) DEFAULT NULL,
  `ownerType` varchar(50) DEFAULT NULL,
  `ownerId` varchar(100) DEFAULT NULL,
  `type` varchar(50) DEFAULT 'purchase',
  `rate` decimal(10,2) DEFAULT NULL,
  `voucherNumber` varchar(100) DEFAULT NULL,
  `godownId` int(11) DEFAULT NULL,
  `mrp` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=595 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_history`
--

LOCK TABLES `purchase_history` WRITE;
/*!40000 ALTER TABLE `purchase_history` DISABLE KEYS */;
INSERT INTO `purchase_history` VALUES
(594,'Cement','1111',NULL,100,'2026-12-01','1','employee','1','purchase',400.00,'PRV/26-27/000001',NULL,NULL);
/*!40000 ALTER TABLE `purchase_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_order_items`
--

DROP TABLE IF EXISTS `purchase_order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_order_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `purchase_order_id` int(11) NOT NULL,
  `item_id` varchar(64) NOT NULL,
  `hsn_code` varchar(32) DEFAULT NULL,
  `quantity` decimal(12,3) NOT NULL DEFAULT 0.000,
  `rate` decimal(15,2) NOT NULL DEFAULT 0.00,
  `discount` decimal(15,2) DEFAULT 0.00,
  `amount` decimal(18,2) NOT NULL DEFAULT 0.00,
  `godown_id` varchar(64) DEFAULT NULL,
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) NOT NULL,
  `owner_id` varchar(64) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `purchase_order_id` (`purchase_order_id`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_order_items`
--

LOCK TABLES `purchase_order_items` WRITE;
/*!40000 ALTER TABLE `purchase_order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchase_order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_orders`
--

DROP TABLE IF EXISTS `purchase_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `number` varchar(32) NOT NULL,
  `party_id` varchar(64) NOT NULL,
  `purchase_ledger_id` varchar(64) NOT NULL,
  `reference_no` varchar(64) DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `order_ref` varchar(128) DEFAULT NULL,
  `terms_of_delivery` varchar(256) DEFAULT NULL,
  `expected_delivery_date` date DEFAULT NULL,
  `status` enum('pending','confirmed','partially_received','completed','cancelled') DEFAULT 'pending',
  `dispatch_destination` varchar(128) DEFAULT NULL,
  `dispatch_through` varchar(128) DEFAULT NULL,
  `dispatch_doc_no` varchar(64) DEFAULT NULL,
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) NOT NULL,
  `owner_id` varchar(64) NOT NULL,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `number` (`number`),
  KEY `company_id` (`company_id`),
  KEY `party_id` (`party_id`),
  KEY `purchase_ledger_id` (`purchase_ledger_id`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_orders`
--

LOCK TABLES `purchase_orders` WRITE;
/*!40000 ALTER TABLE `purchase_orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchase_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_voucher_items`
--

DROP TABLE IF EXISTS `purchase_voucher_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_voucher_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucherId` int(11) DEFAULT NULL,
  `itemId` int(11) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `discount` decimal(10,2) DEFAULT NULL,
  `cgstRate` decimal(5,2) DEFAULT NULL,
  `sgstRate` decimal(5,2) DEFAULT NULL,
  `igstRate` decimal(5,2) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `godownId` int(11) DEFAULT NULL,
  `purchaseLedgerId` int(11) DEFAULT NULL,
  `tdsRate` decimal(10,2) DEFAULT 0.00,
  `discountLedgerId` int(11) DEFAULT NULL,
  `tracking_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucherId` (`voucherId`),
  KEY `itemId` (`itemId`)
) ENGINE=InnoDB AUTO_INCREMENT=949 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_voucher_items`
--

LOCK TABLES `purchase_voucher_items` WRITE;
/*!40000 ALTER TABLE `purchase_voucher_items` DISABLE KEYS */;
INSERT INTO `purchase_voucher_items` VALUES
(947,1174,36,100.00,400.00,0.00,2.50,2.50,0.00,40000.00,NULL,260,0.00,0,NULL),
(948,1175,36,10.00,344.00,0.00,243.00,244.00,0.00,3440.00,NULL,10,0.00,NULL,NULL);
/*!40000 ALTER TABLE `purchase_voucher_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_vouchers`
--

DROP TABLE IF EXISTS `purchase_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `number` varchar(50) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `supplierInvoiceDate` date DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `partyId` int(11) DEFAULT NULL,
  `referenceNo` varchar(100) DEFAULT NULL,
  `dispatchDocNo` varchar(100) DEFAULT NULL,
  `dispatchThrough` varchar(100) DEFAULT NULL,
  `destination` varchar(100) DEFAULT NULL,
  `purchaseLedgerId` int(11) DEFAULT NULL,
  `subtotal` decimal(10,2) DEFAULT NULL,
  `cgstTotal` decimal(10,2) DEFAULT NULL,
  `sgstTotal` decimal(10,2) DEFAULT NULL,
  `igstTotal` decimal(10,2) DEFAULT NULL,
  `discountTotal` decimal(10,2) DEFAULT NULL,
  `total` decimal(10,2) DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `tdsTotal` decimal(10,2) DEFAULT 0.00,
  `mode` varchar(50) DEFAULT 'item-invoice',
  `discountLedgerId` int(11) DEFAULT NULL,
  `synced_from_sales_voucher_id` int(11) DEFAULT NULL,
  `synced_from_company_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `partyId` (`partyId`),
  KEY `purchaseLedgerId` (`purchaseLedgerId`),
  KEY `idx_tenant` (`company_id`,`owner_type`,`owner_id`),
  KEY `idx_pv_tenant_date` (`company_id`,`owner_type`,`owner_id`,`date`)
) ENGINE=InnoDB AUTO_INCREMENT=1176 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_vouchers`
--

LOCK TABLES `purchase_vouchers` WRITE;
/*!40000 ALTER TABLE `purchase_vouchers` DISABLE KEYS */;
INSERT INTO `purchase_vouchers` VALUES
(1174,'PRV/26-27/000001','2026-12-01','2026-12-01',NULL,8,'1',NULL,NULL,NULL,NULL,40000.00,1000.00,1000.00,0.00,0.00,42000.00,1,'employee',1,0.00,'item-invoice',NULL,NULL,NULL),
(1175,'PRV/26-27/000002','2026-10-30','2026-10-30','Auto-synced from Mp_Traders (Sales Inv #b2b/1/26-27)',249,'b2b/1/26-27',NULL,NULL,NULL,10,3440.00,51.60,51.60,0.00,0.00,3543.20,1,'employee',1,0.00,'item-invoice',NULL,1066,47);
/*!40000 ALTER TABLE `purchase_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sale_history`
--

DROP TABLE IF EXISTS `sale_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sale_history` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `companyId` int(11) NOT NULL,
  `ownerType` varchar(50) NOT NULL,
  `ownerId` int(11) NOT NULL,
  `itemId` int(11) DEFAULT NULL,
  `quantity` decimal(15,2) DEFAULT 0.00,
  `rate` decimal(15,2) DEFAULT 0.00,
  `value` decimal(15,2) DEFAULT 0.00,
  `movementType` varchar(50) DEFAULT NULL,
  `movementDate` datetime DEFAULT current_timestamp(),
  `createdAt` datetime DEFAULT current_timestamp(),
  `itemName` varchar(255) DEFAULT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `batchNumber` varchar(255) DEFAULT NULL,
  `qtyChange` int(11) DEFAULT NULL,
  `voucherNumber` varchar(100) DEFAULT NULL,
  `godownId` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=898 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sale_history`
--

LOCK TABLES `sale_history` WRITE;
/*!40000 ALTER TABLE `sale_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `sale_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_order_items`
--

DROP TABLE IF EXISTS `sales_order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_order_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `salesOrderId` int(11) NOT NULL,
  `itemId` int(11) NOT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `rate` decimal(10,2) NOT NULL,
  `discount` decimal(10,2) DEFAULT 0.00,
  `amount` decimal(10,2) NOT NULL,
  `godownId` int(11) DEFAULT NULL,
  `company_id` varchar(64) DEFAULT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  `cgstRate` varchar(20) DEFAULT NULL,
  `sgstRate` varchar(20) DEFAULT NULL,
  `igstRate` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `salesOrderId` (`salesOrderId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_order_items`
--

LOCK TABLES `sales_order_items` WRITE;
/*!40000 ALTER TABLE `sales_order_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_orders`
--

DROP TABLE IF EXISTS `sales_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_orders` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `empId` int(11) NOT NULL,
  `date` date NOT NULL,
  `number` varchar(50) NOT NULL,
  `referenceNo` varchar(100) DEFAULT NULL,
  `partyId` int(11) NOT NULL,
  `salesLedgerId` int(11) NOT NULL,
  `orderRef` varchar(100) DEFAULT NULL,
  `termsOfDelivery` varchar(255) DEFAULT NULL,
  `destination` varchar(255) DEFAULT NULL,
  `dispatchThrough` varchar(255) DEFAULT NULL,
  `dispatchDocNo` varchar(100) DEFAULT NULL,
  `expectedDeliveryDate` datetime NOT NULL,
  `status` varchar(50) NOT NULL,
  `narration` text DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` varchar(64) NOT NULL,
  `owner_type` varchar(32) NOT NULL,
  `owner_id` varchar(64) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_orders`
--

LOCK TABLES `sales_orders` WRITE;
/*!40000 ALTER TABLE `sales_orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_type_settings`
--

DROP TABLE IF EXISTS `sales_type_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_type_settings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` varchar(100) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` varchar(100) NOT NULL,
  `system_code` varchar(50) NOT NULL,
  `prefix` varchar(50) DEFAULT '',
  `suffix` varchar(50) DEFAULT '',
  `current_no` int(11) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_company_system_code` (`company_id`,`owner_type`,`owner_id`,`system_code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_type_settings`
--

LOCK TABLES `sales_type_settings` WRITE;
/*!40000 ALTER TABLE `sales_type_settings` DISABLE KEYS */;
INSERT INTO `sales_type_settings` VALUES
(1,'1','employee','1','B2C','b2c/','/26-27',1,'2026-11-04 17:32:26','2026-11-04 17:32:26');
/*!40000 ALTER TABLE `sales_type_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_types`
--

DROP TABLE IF EXISTS `sales_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_types` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `sales_type` varchar(50) NOT NULL,
  `type` varchar(50) NOT NULL,
  `prefix` varchar(50) NOT NULL,
  `suffix` varchar(50) NOT NULL,
  `current_no` int(11) NOT NULL DEFAULT 1,
  `company_id` varchar(100) DEFAULT NULL,
  `owner_type` varchar(50) DEFAULT NULL,
  `owner_id` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_types`
--

LOCK TABLES `sales_types` WRITE;
/*!40000 ALTER TABLE `sales_types` DISABLE KEYS */;
INSERT INTO `sales_types` VALUES
(3,'B2B','Sales','b2b/','/26-27',2,'1','employee','1','2026-09-02 16:57:03','2026-10-04 07:34:29'),
(4,'B2C','Sales','','',1,'1','employee','1','2026-10-09 18:23:34','2026-10-09 18:23:34');
/*!40000 ALTER TABLE `sales_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_voucher_items`
--

DROP TABLE IF EXISTS `sales_voucher_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_voucher_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucherId` int(11) DEFAULT NULL,
  `salesLedgerId` int(11) DEFAULT NULL,
  `itemId` int(11) DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT NULL,
  `rate` decimal(10,2) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `cgstRate` decimal(5,2) DEFAULT 0.00,
  `sgstRate` decimal(5,2) DEFAULT 0.00,
  `igstRate` decimal(5,2) DEFAULT 0.00,
  `discount` decimal(12,2) DEFAULT 0.00,
  `hsnCode` varchar(16) DEFAULT NULL,
  `batchNumber` varchar(32) DEFAULT NULL,
  `godownId` varchar(64) DEFAULT NULL,
  `discountLedgerId` int(11) DEFAULT NULL,
  `tracking_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucherId` (`voucherId`),
  KEY `itemId` (`itemId`)
) ENGINE=InnoDB AUTO_INCREMENT=1051 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_voucher_items`
--

LOCK TABLES `sales_voucher_items` WRITE;
/*!40000 ALTER TABLE `sales_voucher_items` DISABLE KEYS */;
INSERT INTO `sales_voucher_items` VALUES
(826,1066,236,33,10.00,344.00,3440.00,243.00,244.00,0.00,0.00,'1111','','',0,NULL);
/*!40000 ALTER TABLE `sales_voucher_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_vouchers`
--

DROP TABLE IF EXISTS `sales_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `number` varchar(100) NOT NULL,
  `date` date NOT NULL,
  `narration` text DEFAULT NULL,
  `partyId` int(11) DEFAULT NULL,
  `referenceNo` varchar(100) DEFAULT NULL,
  `dispatchDocNo` varchar(100) DEFAULT NULL,
  `dispatchThrough` varchar(100) DEFAULT NULL,
  `destination` varchar(255) DEFAULT NULL,
  `subtotal` decimal(10,2) DEFAULT NULL,
  `cgstTotal` decimal(10,2) DEFAULT NULL,
  `sgstTotal` decimal(10,2) DEFAULT NULL,
  `igstTotal` decimal(10,2) DEFAULT NULL,
  `discountTotal` decimal(10,2) DEFAULT NULL,
  `total` decimal(10,2) DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` varchar(64) DEFAULT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  `type` varchar(16) DEFAULT NULL,
  `isQuotation` tinyint(1) DEFAULT 0,
  `salesLedgerId` varchar(64) DEFAULT NULL,
  `supplierInvoiceDate` date DEFAULT NULL,
  `sales_type_id` varchar(100) DEFAULT NULL,
  `bill_no` varchar(100) DEFAULT NULL,
  `mode` varchar(50) DEFAULT 'item-invoice',
  `approxDistance` varchar(50) DEFAULT NULL,
  `overallDiscountLedgerId` int(11) DEFAULT NULL,
  `overallDiscountAmount` decimal(10,2) DEFAULT NULL,
  `overall_discount_percent` decimal(5,2) DEFAULT NULL,
  `is_gst_synced` tinyint(1) DEFAULT 0,
  `synced_to_company_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `partyId` (`partyId`),
  KEY `idx_sv_tenant_date` (`company_id`,`owner_type`,`owner_id`,`date`)
) ENGINE=InnoDB AUTO_INCREMENT=1291 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_vouchers`
--

LOCK TABLES `sales_vouchers` WRITE;
/*!40000 ALTER TABLE `sales_vouchers` DISABLE KEYS */;
INSERT INTO `sales_vouchers` VALUES
(1066,'b2b/1/26-27','2026-10-30','',242,'1',NULL,NULL,NULL,3440.00,51.60,51.60,0.00,0.00,3543.20,'2026-10-30 17:17:32','47','employee','109','sales',0,NULL,NULL,NULL,'b2b/1/26-27','item-invoice',NULL,NULL,0.00,0.00,1,1);
/*!40000 ALTER TABLE `sales_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `scenarios`
--

DROP TABLE IF EXISTS `scenarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `scenarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `include_actuals` tinyint(1) DEFAULT 0,
  `included_voucher_types` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `excluded_voucher_types` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `from_date` date DEFAULT NULL,
  `to_date` date DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT NULL,
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `scenarios`
--

LOCK TABLES `scenarios` WRITE;
/*!40000 ALTER TABLE `scenarios` DISABLE KEYS */;
/*!40000 ALTER TABLE `scenarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schema_migrations`
--

DROP TABLE IF EXISTS `schema_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `schema_migrations` (
  `migration_name` varchar(100) NOT NULL,
  `executed_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`migration_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schema_migrations`
--

LOCK TABLES `schema_migrations` WRITE;
/*!40000 ALTER TABLE `schema_migrations` DISABLE KEYS */;
INSERT INTO `schema_migrations` VALUES
('unified_users_v1','2026-10-13 18:07:47');
/*!40000 ALTER TABLE `schema_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `set_profit`
--

DROP TABLE IF EXISTS `set_profit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `set_profit` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `customer_type` varchar(50) DEFAULT NULL,
  `method` varchar(50) DEFAULT NULL,
  `value` decimal(10,2) DEFAULT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `wholesale_method` varchar(50) DEFAULT NULL,
  `wholesale_value` decimal(10,2) DEFAULT NULL,
  `retailer_method` varchar(50) DEFAULT NULL,
  `retailer_value` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_owner` (`owner_type`,`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `set_profit`
--

LOCK TABLES `set_profit` WRITE;
/*!40000 ALTER TABLE `set_profit` DISABLE KEYS */;
INSERT INTO `set_profit` VALUES
(1,NULL,NULL,NULL,'employee',1,'2026-06-25 08:21:11','profit_percentage',2.00,'profit_percentage',5.00);
/*!40000 ALTER TABLE `set_profit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_attributes`
--

DROP TABLE IF EXISTS `stock_attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_attributes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `value` text DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_attributes`
--

LOCK TABLES `stock_attributes` WRITE;
/*!40000 ALTER TABLE `stock_attributes` DISABLE KEYS */;
INSERT INTO `stock_attributes` VALUES
(7,'imei',NULL),
(8,'colour',NULL),
(9,'brand',NULL),
(10,'most',NULL),
(11,'gram',NULL);
/*!40000 ALTER TABLE `stock_attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_categories`
--

DROP TABLE IF EXISTS `stock_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_categories` (
  `id` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `parent` varchar(50) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_categories`
--

LOCK TABLES `stock_categories` WRITE;
/*!40000 ALTER TABLE `stock_categories` DISABLE KEYS */;
INSERT INTO `stock_categories` VALUES
('SC-1777619861560','services','1',NULL,'2026-05-01 07:17:41','2026-05-01 07:17:41',1,'employee',1),
('SC-1793380436325','Cement','3',NULL,'2026-10-30 17:13:56','2026-10-30 17:13:56',47,'employee',109);
/*!40000 ALTER TABLE `stock_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_groups`
--

DROP TABLE IF EXISTS `stock_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_groups` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `parent` varchar(50) DEFAULT NULL,
  `should_quantities_be_added` tinyint(1) DEFAULT 1,
  `set_alter_hsn` tinyint(1) DEFAULT 0,
  `hsn_sac_classification_id` varchar(50) DEFAULT NULL,
  `hsn_code` varchar(50) DEFAULT NULL,
  `hsn_description` text DEFAULT NULL,
  `set_alter_gst` tinyint(1) DEFAULT 0,
  `gst_classification_id` varchar(50) DEFAULT NULL,
  `taxability` varchar(50) DEFAULT NULL,
  `gst_rate` decimal(5,2) DEFAULT NULL,
  `cess` decimal(5,2) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_groups`
--

LOCK TABLES `stock_groups` WRITE;
/*!40000 ALTER TABLE `stock_groups` DISABLE KEYS */;
INSERT INTO `stock_groups` VALUES
(1,'18% services',NULL,1,0,NULL,NULL,NULL,0,NULL,'Taxable',0.00,0.00,'2026-05-01 07:17:14',1,'employee',1),
(3,'18% Stock',NULL,1,0,NULL,NULL,NULL,0,NULL,'Taxable',0.00,0.00,'2026-10-30 17:13:38',47,'employee',109);
/*!40000 ALTER TABLE `stock_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_item_attribute_tracking`
--

DROP TABLE IF EXISTS `stock_item_attribute_tracking`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_item_attribute_tracking` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `stock_item_id` int(11) NOT NULL,
  `primary_attribute_id` int(11) NOT NULL,
  `quantity` decimal(10,2) NOT NULL DEFAULT 0.00,
  `rate` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_value` decimal(10,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `primary_attribute_value` varchar(255) DEFAULT NULL,
  `mode` varchar(50) DEFAULT 'opening',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_item_attribute_tracking`
--

LOCK TABLES `stock_item_attribute_tracking` WRITE;
/*!40000 ALTER TABLE `stock_item_attribute_tracking` DISABLE KEYS */;
INSERT INTO `stock_item_attribute_tracking` VALUES
(10,31,7,10.00,10.00,100.00,'2026-10-21 15:29:31','333333','opening');
/*!40000 ALTER TABLE `stock_item_attribute_tracking` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_item_attributes`
--

DROP TABLE IF EXISTS `stock_item_attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_item_attributes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `stock_item_id` int(11) NOT NULL,
  `attribute_id` int(11) NOT NULL,
  `attribute_value` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_item_attributes`
--

LOCK TABLES `stock_item_attributes` WRITE;
/*!40000 ALTER TABLE `stock_item_attributes` DISABLE KEYS */;
INSERT INTO `stock_item_attributes` VALUES
(60,30,11,NULL,'2026-08-14 10:24:45'),
(61,30,10,NULL,'2026-08-14 10:24:45');
/*!40000 ALTER TABLE `stock_item_attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_item_batches`
--

DROP TABLE IF EXISTS `stock_item_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_item_batches` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `stockItemId` int(11) NOT NULL,
  `batchName` varchar(100) NOT NULL,
  `batchNumber` varchar(255) NOT NULL,
  `manufacturingDate` date DEFAULT NULL,
  `expiryDate` date DEFAULT NULL,
  `quantity` decimal(10,2) DEFAULT 0.00,
  `availableQuantity` decimal(10,2) DEFAULT 0.00,
  `costPrice` decimal(12,2) DEFAULT 0.00,
  `mrp` decimal(12,2) DEFAULT 0.00,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `updatedAt` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_batch_per_item` (`stockItemId`,`batchNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_item_batches`
--

LOCK TABLES `stock_item_batches` WRITE;
/*!40000 ALTER TABLE `stock_item_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_item_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_items`
--

DROP TABLE IF EXISTS `stock_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `hsnCode` varchar(50) DEFAULT NULL,
  `taxType` varchar(50) DEFAULT 'Taxable',
  `enableBatchTracking` tinyint(1) DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `barcode` varchar(200) NOT NULL,
  `batches` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `type` varchar(50) DEFAULT 'opening',
  `categoryId` varchar(50) DEFAULT NULL,
  `gstLedgerId` int(11) DEFAULT NULL,
  `cgstLedgerId` int(11) DEFAULT NULL,
  `sgstLedgerId` int(11) DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `is_visible` tinyint(1) DEFAULT 1,
  `attributeId` int(11) DEFAULT NULL,
  `gstRate` decimal(5,2) DEFAULT 0.00,
  `godown_id` int(11) DEFAULT NULL,
  `tracking_type` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_items`
--

LOCK TABLES `stock_items` WRITE;
/*!40000 ALTER TABLE `stock_items` DISABLE KEYS */;
INSERT INTO `stock_items` VALUES
(14,'Biscute','2','1111','Taxable',1,'2026-05-23 09:34:33',1,'employee',1,'8908375740717','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,0.00,NULL,NULL),
(15,'Mobile','2','4444','Taxable',1,'2026-05-23 09:35:44',1,'employee',1,'8906627161242','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,0.00,NULL,NULL),
(16,'Nuvoco cement psc','2','25232940','Taxable',1,'2026-05-26 05:45:03',1,'employee',1,'8909506983966','[]','opening','SC-1777619861560',92,93,94,NULL,1,NULL,0.00,NULL,NULL),
(17,'Nuvoco cement crt','2','25232940','Taxable',1,'2026-05-26 05:45:43',1,'employee',1,'8901703133601','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,0.00,NULL,NULL),
(18,'Nuvoco cement Uno','2','25232940','Taxable',1,'2026-05-26 05:46:08',1,'employee',1,'8909264326197','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,0.00,NULL,NULL),
(21,'Biscute','2','4444','Taxable',1,'2026-06-02 10:49:01',1,'employee',1,'8903654638563','[{\"batchName\":null,\"batchQuantity\":10,\"batchRate\":200,\"batchExpiryDate\":null,\"mode\":\"purchase\",\"batchManufacturingDate\":null,\"mrp\":0}]','opening','SC-1777619861560',84,85,86,NULL,1,NULL,0.00,NULL,NULL),
(25,'M.S.Bars','2','721420','Taxable',1,'2026-06-17 07:29:23',1,'employee',1,'232378222515','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,18.00,NULL,NULL),
(26,'PSC PP_EU CEMENT','2','25232940','Taxable',1,'2026-06-17 07:42:08',1,'employee',1,'669599711798','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,18.00,NULL,NULL),
(28,'CLRTLSCWWARRANTYCARD 1PC','2','482110','Taxable',1,'2026-06-22 08:22:00',1,'employee',1,'658414622429','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,0.00,NULL,NULL),
(29,'ZBHO M 1WC+ 10L / 38246090 / 10 L per 1 EA','2','9061000032','Taxable',1,'2026-06-22 08:23:15',1,'employee',1,'269553381135','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,18.00,NULL,NULL),
(30,'Abc','1','4444','Taxable',1,'2026-06-25 09:41:29',1,'employee',1,'8906456732316','[]','opening','SC-1777619861560',74,76,78,NULL,1,NULL,18.00,1,NULL),
(31,'i phone 10','2','1111','Taxable',1,'2026-08-08 06:25:07',1,'employee',1,'8900013613032','[]','opening','SC-1777619861560',84,93,94,NULL,1,NULL,18.00,NULL,'attribute'),
(33,'Cement','5','1111','Taxable',1,'2026-10-30 17:16:20',47,'employee',109,'8908870261212','[]','opening','SC-1793380436325',241,243,244,NULL,1,NULL,3.00,NULL,NULL),
(35,'GST Sync Smart Meter','1','8504','Taxable',0,'2026-10-30 18:32:05',1,'employee',1,'',NULL,'opening',NULL,NULL,NULL,NULL,NULL,1,NULL,0.00,NULL,NULL),
(36,'Cement','2','1111','Taxable',1,'2026-10-30 18:42:53',1,'employee',1,'','[{\"batchName\":null,\"batchQuantity\":100,\"batchRate\":400,\"batchExpiryDate\":null,\"mode\":\"purchase\",\"batchManufacturingDate\":null,\"mrp\":0}]','opening','SC-1777619861560',84,85,86,NULL,1,NULL,0.00,NULL,NULL);
/*!40000 ALTER TABLE `stock_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_journal_entries`
--

DROP TABLE IF EXISTS `stock_journal_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_journal_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `ledger_id` int(11) DEFAULT NULL,
  `type` enum('debit','credit') NOT NULL,
  `quantity` decimal(12,2) DEFAULT NULL,
  `rate` decimal(12,2) DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL,
  `batch_no` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_journal_entries`
--

LOCK TABLES `stock_journal_entries` WRITE;
/*!40000 ALTER TABLE `stock_journal_entries` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_journal_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_journal_vouchers`
--

DROP TABLE IF EXISTS `stock_journal_vouchers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_journal_vouchers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `number` varchar(50) NOT NULL,
  `narration` text DEFAULT NULL,
  `employee_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_journal_vouchers`
--

LOCK TABLES `stock_journal_vouchers` WRITE;
/*!40000 ALTER TABLE `stock_journal_vouchers` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_journal_vouchers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_purchase`
--

DROP TABLE IF EXISTS `stock_purchase`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_purchase` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `stockGroupId` int(11) DEFAULT NULL,
  `categoryId` int(11) DEFAULT NULL,
  `unit` varchar(50) NOT NULL,
  `openingBalance` decimal(15,2) DEFAULT 0.00,
  `openingValue` decimal(15,2) DEFAULT 0.00,
  `hsnCode` varchar(50) DEFAULT NULL,
  `gstRate` decimal(5,2) DEFAULT 0.00,
  `taxType` varchar(50) DEFAULT NULL,
  `standardPurchaseRate` decimal(15,2) DEFAULT 0.00,
  `standardSaleRate` decimal(15,2) DEFAULT 0.00,
  `enableBatchTracking` tinyint(1) DEFAULT 0,
  `allowNegativeStock` tinyint(1) DEFAULT 0,
  `maintainInPieces` tinyint(1) DEFAULT 0,
  `secondaryUnit` varchar(50) DEFAULT NULL,
  `barcode` varchar(100) DEFAULT NULL,
  `company_id` int(11) DEFAULT NULL,
  `owner_type` varchar(50) DEFAULT NULL,
  `owner_id` int(11) DEFAULT NULL,
  `batches` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`batches`)),
  `type` varchar(50) DEFAULT 'purchase',
  `createdAt` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_purchase`
--

LOCK TABLES `stock_purchase` WRITE;
/*!40000 ALTER TABLE `stock_purchase` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_purchase` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_units`
--

DROP TABLE IF EXISTS `stock_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_units` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `symbol` varchar(20) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `company_id` int(11) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` int(11) NOT NULL,
  `type` varchar(20) DEFAULT 'Simple',
  `formalName` varchar(100) DEFAULT NULL,
  `decimalPlaces` int(11) DEFAULT 2,
  `firstUnit` varchar(50) DEFAULT NULL,
  `conversionFactor` decimal(10,3) DEFAULT NULL,
  `secondUnit` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_company_id` (`company_id`),
  KEY `idx_owner_type` (`owner_type`),
  KEY `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_units`
--

LOCK TABLES `stock_units` WRITE;
/*!40000 ALTER TABLE `stock_units` DISABLE KEYS */;
INSERT INTO `stock_units` VALUES
(1,'kg','KG','2026-05-01 07:18:04',1,'employee',1,'Simple',NULL,0,NULL,1.000,NULL),
(2,'Bags','BG','2026-05-19 10:24:37',1,'employee',1,'Simple',NULL,1,NULL,1.000,NULL),
(4,'1 BG of 1 BG','BG of 1 BG','2026-05-21 10:26:07',1,'employee',1,'Simple',NULL,2,NULL,NULL,NULL),
(5,'Bag','BG','2026-10-30 17:14:32',47,'employee',109,'Simple',NULL,2,NULL,1.000,NULL);
/*!40000 ALTER TABLE `stock_units` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subscription_coupons`
--

DROP TABLE IF EXISTS `subscription_coupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscription_coupons` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `discountType` enum('percentage','fixed') NOT NULL,
  `discountValue` decimal(10,2) NOT NULL,
  `applicableDuration` enum('monthly','yearly','all') DEFAULT 'all',
  `expiryDate` date DEFAULT NULL,
  `maxUses` int(11) DEFAULT 0,
  `currentUses` int(11) DEFAULT 0,
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subscription_coupons`
--

LOCK TABLES `subscription_coupons` WRITE;
/*!40000 ALTER TABLE `subscription_coupons` DISABLE KEYS */;
/*!40000 ALTER TABLE `subscription_coupons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subscription_plans`
--

DROP TABLE IF EXISTS `subscription_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `subscription_plans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `duration` enum('monthly','yearly') NOT NULL,
  `features` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`features`)),
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subscription_plans`
--

LOCK TABLES `subscription_plans` WRITE;
/*!40000 ALTER TABLE `subscription_plans` DISABLE KEYS */;
/*!40000 ALTER TABLE `subscription_plans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbadmin`
--

DROP TABLE IF EXISTS `tbadmin`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbadmin` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tbadmin_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbadmin`
--

LOCK TABLES `tbadmin` WRITE;
/*!40000 ALTER TABLE `tbadmin` DISABLE KEYS */;
INSERT INTO `tbadmin` VALUES
(1,'admin@apnabook.com','$2b$10$lNFCN1f9VP0foEsT73.afusVVxsofFimxX1jJOxYc3hvyAwWBvXQi','2026-05-02 04:30:59');
/*!40000 ALTER TABLE `tbadmin` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbca`
--

DROP TABLE IF EXISTS `tbca`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbca` (
  `fdSiNo` int(11) NOT NULL AUTO_INCREMENT,
  `fdname` varchar(255) NOT NULL,
  `fdphone` varchar(20) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `fdpassword` varchar(255) NOT NULL,
  `fdstatus` enum('active','suspended') DEFAULT 'active',
  `fdlast_login` datetime DEFAULT current_timestamp(),
  `fdterms_file` varchar(255) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_free` tinyint(1) NOT NULL DEFAULT 1,
  `access_type` enum('free','paid') NOT NULL DEFAULT 'free',
  `free_valid_until` datetime DEFAULT NULL,
  `is_free_trial_enabled` tinyint(1) NOT NULL DEFAULT 0 COMMENT '0 = Trial disabled, 1 = Trial enabled',
  `trial_start_date` datetime DEFAULT NULL COMMENT 'Date/time trial was initiated',
  `trial_expiry_date` datetime DEFAULT NULL COMMENT 'Custom trial expiration date/time',
  `trial_granted_by` int(11) DEFAULT NULL COMMENT 'Admin ID who granted/updated the trial',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp() COMMENT 'Timestamp of last trial modification',
  PRIMARY KEY (`fdSiNo`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_tbca_trial_status` (`is_free_trial_enabled`,`trial_expiry_date`)
) ENGINE=MyISAM AUTO_INCREMENT=22 DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbca`
--

LOCK TABLES `tbca` WRITE;
/*!40000 ALTER TABLE `tbca` DISABLE KEYS */;
INSERT INTO `tbca` VALUES
(14,'Ayush Kumar','1234567890','a@gmail.com','$2b$10$SgI0jey86Ek1jBNhMdkB3e8oV/.Pc/BpIxH2Usz3IwLPFcxwN6J1a','active','2026-11-27 21:53:38',NULL,NULL,0,'paid',NULL,1,'2026-11-05 09:25:14','2026-12-05 23:59:59',1,'2026-11-27 16:23:38'),
(19,'Kumar','8709916110','k@gmail.com','$2b$10$zxhg8eJenK1dOQyi8h1FF.H/FHSdIDx55.0OXurAOd8ngm88RvRTi','active','2026-11-27 21:53:21',NULL,NULL,1,'free',NULL,1,'2026-11-25 23:31:29','2027-05-25 23:59:59',1,'2026-11-27 16:23:21');
/*!40000 ALTER TABLE `tbca` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbcaemployeecompanies`
--

DROP TABLE IF EXISTS `tbcaemployeecompanies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbcaemployeecompanies` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ca_employee_id` int(11) NOT NULL,
  `company_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ca_employee_id` (`ca_employee_id`),
  KEY `company_id` (`company_id`),
  CONSTRAINT `tbCAEmployeeCompanies_ibfk_1` FOREIGN KEY (`ca_employee_id`) REFERENCES `tbcaemployees` (`id`),
  CONSTRAINT `tbCAEmployeeCompanies_ibfk_2` FOREIGN KEY (`company_id`) REFERENCES `tbcompanies` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbcaemployeecompanies`
--

LOCK TABLES `tbcaemployeecompanies` WRITE;
/*!40000 ALTER TABLE `tbcaemployeecompanies` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbcaemployeecompanies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbcaemployees`
--

DROP TABLE IF EXISTS `tbcaemployees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbcaemployees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ca_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `adhar` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbcaemployees`
--

LOCK TABLES `tbcaemployees` WRITE;
/*!40000 ALTER TABLE `tbcaemployees` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbcaemployees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbcompanies`
--

DROP TABLE IF EXISTS `tbcompanies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbcompanies` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `financial_year` varchar(50) DEFAULT NULL,
  `books_beginning_year` varchar(50) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `pin` varchar(10) DEFAULT NULL,
  `phone_number` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `pan_number` varchar(20) DEFAULT NULL,
  `gst_number` varchar(30) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `country` varchar(100) DEFAULT 'India',
  `tax_type` enum('GST','VAT') DEFAULT 'GST',
  `employee_id` int(11) DEFAULT NULL,
  `accountant_id` int(11) DEFAULT NULL,
  `vault_password` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `vat_number` varchar(30) DEFAULT NULL,
  `fdAccountType` varchar(50) DEFAULT NULL,
  `fdAccountantName` varchar(100) DEFAULT NULL,
  `tan_number` varchar(20) DEFAULT NULL,
  `back_date_allowed` tinyint(1) DEFAULT 1,
  `assessee_name` varchar(100) DEFAULT NULL,
  `company_type` varchar(50) DEFAULT NULL,
  `admin_ledgers_imported` tinyint(1) DEFAULT 0,
  `created_by_type` enum('user','accountant') DEFAULT 'user',
  `created_by_id` int(11) DEFAULT NULL,
  `assigned_user_id` int(11) DEFAULT NULL,
  `accountant_locked_until` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `employee_id` (`employee_id`),
  KEY `idx_tbcompanies_accountant_id` (`accountant_id`),
  KEY `idx_tbcomp_created_by` (`created_by_type`,`created_by_id`),
  KEY `idx_tbcomp_assigned_user` (`assigned_user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=58 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbcompanies`
--

LOCK TABLES `tbcompanies` WRITE;
/*!40000 ALTER TABLE `tbcompanies` DISABLE KEYS */;
INSERT INTO `tbcompanies` VALUES
(1,'ApnoTax solutions','2026-27','2026-09-01','vigyan vihar colony near hawai adda dhanbad','826004','','arvind12601@gmail.com','BDAPP6208H','20AAACL4159L1ZE','Jharkhand(20)','India','GST',1,NULL,NULL,'2026-05-01 07:14:19',NULL,'accountant','Kumar','ABCDE1234G',1,NULL,NULL,1,'user',1,NULL,'2027-03-31'),
(20,'ApnoTax solutions 2','2026-27','2026-10-13','Ranchi','834001','1234567890','arvind12601@gmail.com','BDAPP6208H','','Jharkhand(20)','India','GST',1,NULL,NULL,'2026-10-13 17:21:09',NULL,'self',NULL,'ABCDE1234G',1,'Ayush','Proprietor',0,'user',1,NULL,NULL),
(46,'Accountent','2026-27','2026-04-01','DB','','1234567890','','ABCDEF1234','20AAACL4159L1ZD','Delhi','India','GST',0,NULL,NULL,'2026-10-28 17:11:29',NULL,'accountant','Ayush Kumar','',1,'','Private Limited',1,'accountant',NULL,NULL,NULL),
(47,'Mp_Traders','2026-27','2026-10-30','Ranchi','834001','9431533243','ayushsingh0455@gmail.com','ABCDE1234F','20ABCDE1234F1Z5','Jharkhand(20)','India','GST',109,NULL,NULL,'2026-10-30 17:07:08',NULL,'self',NULL,'ABCDE1234G',1,'Ayush',NULL,1,'user',109,NULL,NULL);
/*!40000 ALTER TABLE `tbcompanies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbemployees`
--

DROP TABLE IF EXISTS `tbemployees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbemployees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `firstName` varchar(100) DEFAULT NULL,
  `lastName` varchar(100) NOT NULL,
  `pan` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phoneNumber` varchar(100) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `userLimit` int(11) DEFAULT 1,
  `fdterms_file` varchar(255) DEFAULT NULL,
  `trial_started_at` datetime DEFAULT NULL,
  `trial_expires_at` datetime DEFAULT NULL,
  `is_purchased` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `uq_tbemployees_pan` (`pan`)
) ENGINE=InnoDB AUTO_INCREMENT=117 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbemployees`
--

LOCK TABLES `tbemployees` WRITE;
/*!40000 ALTER TABLE `tbemployees` DISABLE KEYS */;
INSERT INTO `tbemployees` VALUES
(1,'A','k','BDAPP6208H','VIHYAN VIHAR COLONY DHANBAD 826004','arvind12601@gmail.com','1234567890','$2b$10$o0kxC43BqdN3ep1E5s25f.KnTA.rXecbiN2V2uERTVQv3Ki3N/uxm','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJlbWFpbCI6ImFydmluZDEyNjAxQGdtYWlsLmNvbSIsImlhdCI6MTc3NzYxOTU4MSwiZXhwIjoxNzc4MjI0MzgxfQ.jpG6xUTdWuTWKaeckgARWguvMY3Vc_PSkKqrkwZdNF4','2026-05-01 07:13:01',5,NULL,NULL,NULL,0),
(109,'Ayush','Kumar','ABCDE1234F','Palamu','ayushsingh0455@gmail.com','9431533243','$2b$10$CW7EigzVRgBRiAj3ILFiG.MOwp6Y6ygJtvKAxAdXbnfMbqxzPlfeC','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MTA5LCJlbWFpbCI6ImF5dXNoc2luZ2gwNDU1QGdtYWlsLmNvbSIsInJvbGUiOiJlbXBsb3llZSIsInVzZXJUeXBlIjoiZW1wbG95ZWUiLCJpYXQiOjE3OTMzNzk5MDYsImV4cCI6MTc5Mzk4NDcwNn0.bffgjeJiaqWaE9syPrDEJ-90b16rKr3kSnx_mCvCBD4','2026-10-30 17:05:06',1,NULL,NULL,NULL,0);
/*!40000 ALTER TABLE `tbemployees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbgstr3breturns`
--

DROP TABLE IF EXISTS `tbgstr3breturns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbgstr3breturns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `employeeId` int(11) DEFAULT NULL,
  `gstin` varchar(20) DEFAULT NULL,
  `returnPeriod` varchar(20) DEFAULT NULL,
  `outwardSupplies` decimal(10,2) DEFAULT NULL,
  `interstateSupplies` decimal(10,2) DEFAULT NULL,
  `otherOutwardSupplies` decimal(10,2) DEFAULT NULL,
  `nilRatedSupplies` decimal(10,2) DEFAULT NULL,
  `inwardReverseCharge` decimal(10,2) DEFAULT NULL,
  `nonGstSupplies` decimal(10,2) DEFAULT NULL,
  `inputTaxCreditEligible` decimal(10,2) DEFAULT NULL,
  `inputTaxCreditIneligible` decimal(10,2) DEFAULT NULL,
  `interestLateFees` decimal(10,2) DEFAULT NULL,
  `taxPayable` decimal(10,2) DEFAULT NULL,
  `taxPaid` decimal(10,2) DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbgstr3breturns`
--

LOCK TABLES `tbgstr3breturns` WRITE;
/*!40000 ALTER TABLE `tbgstr3breturns` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbgstr3breturns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbgstregistrations`
--

DROP TABLE IF EXISTS `tbgstregistrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbgstregistrations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `state` varchar(100) DEFAULT NULL,
  `registrationType` varchar(100) DEFAULT NULL,
  `assesseeOfOtherTerritory` enum('yes','no') DEFAULT 'no',
  `gstNumber` varchar(30) DEFAULT NULL,
  `periodicityOfGstr1` varchar(50) DEFAULT NULL,
  `gstApplicableFrom` date DEFAULT NULL,
  `eWayBillApplicable` enum('yes','no') DEFAULT 'no',
  `eWayBillThresholdLimit` decimal(12,2) DEFAULT 0.00,
  `eWayBillIntrastate` enum('yes','no') DEFAULT 'no',
  `provideLutBond` enum('yes','no') DEFAULT 'no',
  `lutBondNumber` varchar(50) DEFAULT NULL,
  `lutBondValidity` date DEFAULT NULL,
  `taxLiabilityOnAdvanceReceipts` enum('yes','no') DEFAULT 'no',
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbgstregistrations`
--

LOCK TABLES `tbgstregistrations` WRITE;
/*!40000 ALTER TABLE `tbgstregistrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbgstregistrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbpermissions`
--

DROP TABLE IF EXISTS `tbpermissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbpermissions` (
  `permission_id` int(11) NOT NULL AUTO_INCREMENT,
  `permission_name` varchar(50) NOT NULL,
  `description` text DEFAULT NULL,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `permission_name` (`permission_name`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbpermissions`
--

LOCK TABLES `tbpermissions` WRITE;
/*!40000 ALTER TABLE `tbpermissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbpermissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbrolepermissions`
--

DROP TABLE IF EXISTS `tbrolepermissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbrolepermissions` (
  `role_id` int(11) NOT NULL,
  `screen_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL,
  PRIMARY KEY (`role_id`,`screen_id`,`permission_id`),
  KEY `screen_id` (`screen_id`),
  KEY `permission_id` (`permission_id`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbrolepermissions`
--

LOCK TABLES `tbrolepermissions` WRITE;
/*!40000 ALTER TABLE `tbrolepermissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbrolepermissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbroles`
--

DROP TABLE IF EXISTS `tbroles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbroles` (
  `role_id` int(11) NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) NOT NULL,
  `description` text DEFAULT NULL,
  `is_system` tinyint(4) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`role_id`)
) ENGINE=MyISAM AUTO_INCREMENT=3 DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbroles`
--

LOCK TABLES `tbroles` WRITE;
/*!40000 ALTER TABLE `tbroles` DISABLE KEYS */;
INSERT INTO `tbroles` VALUES
(1,'User','Standard role created for User',0,'2026-10-27 18:37:04','2026-10-27 18:37:04'),
(2,'Data Entry','Standard role created for Data Entry',0,'2026-10-31 17:14:57','2026-10-31 17:14:57');
/*!40000 ALTER TABLE `tbroles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbscreens`
--

DROP TABLE IF EXISTS `tbscreens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbscreens` (
  `screen_id` int(11) NOT NULL AUTO_INCREMENT,
  `screen_name` varchar(100) NOT NULL,
  `screen_path` varchar(255) DEFAULT NULL,
  `parent_id` int(11) DEFAULT NULL,
  `sort_order` int(11) DEFAULT 0,
  PRIMARY KEY (`screen_id`),
  UNIQUE KEY `screen_name` (`screen_name`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbscreens`
--

LOCK TABLES `tbscreens` WRITE;
/*!40000 ALTER TABLE `tbscreens` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbscreens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbscreens_old`
--

DROP TABLE IF EXISTS `tbscreens_old`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbscreens_old` (
  `screen_id` int(11) NOT NULL AUTO_INCREMENT,
  `screen_name` varchar(100) NOT NULL,
  `screen_path` varchar(255) NOT NULL,
  PRIMARY KEY (`screen_id`),
  UNIQUE KEY `screen_name` (`screen_name`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbscreens_old`
--

LOCK TABLES `tbscreens_old` WRITE;
/*!40000 ALTER TABLE `tbscreens_old` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbscreens_old` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbuserroles`
--

DROP TABLE IF EXISTS `tbuserroles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbuserroles` (
  `user_id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `role_id` (`role_id`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbuserroles`
--

LOCK TABLES `tbuserroles` WRITE;
/*!40000 ALTER TABLE `tbuserroles` DISABLE KEYS */;
/*!40000 ALTER TABLE `tbuserroles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tbusers`
--

DROP TABLE IF EXISTS `tbusers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tbusers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `company_id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `employee_id` int(11) NOT NULL,
  `accountant_id` int(11) DEFAULT NULL,
  `email` varchar(250) NOT NULL,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `phone` varchar(20) DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `status` enum('active','inactive','suspended') DEFAULT 'active',
  `last_login` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tbusers_company_username` (`company_id`,`username`),
  KEY `company_id` (`company_id`),
  KEY `employee_id` (`employee_id`),
  KEY `idx_tbusers_accountant_id` (`accountant_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tbusers`
--

LOCK TABLES `tbusers` WRITE;
/*!40000 ALTER TABLE `tbusers` DISABLE KEYS */;
INSERT INTO `tbusers` VALUES
(2,20,0,1,NULL,'arvind12601@gmail.com','two@gmail.com','$2b$10$TzwzyZ4.diCacFRpogrA4OOlxi1YD6YwpVJp5ONyasumgVecNV0Bu','2026-10-13 17:23:09',NULL,NULL,'active',NULL),
(8,46,1,0,14,'account@gmail.com','account@gmail.com','$2b$10$Uxh31FTF00R0eZb9i8TNmunC8z.aMg4qL6rWan9d9rdQlevV2QiCa','2026-10-29 15:35:37','','','active',NULL);
/*!40000 ALTER TABLE `tbusers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27eq_challans`
--

DROP TABLE IF EXISTS `tcs_27eq_challans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27eq_challans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `bsr_code` varchar(20) DEFAULT NULL,
  `date_of_deposit` date NOT NULL,
  `challan_serial_no` varchar(50) DEFAULT NULL,
  `tax` decimal(15,2) DEFAULT 0.00,
  `surcharge` decimal(15,2) DEFAULT 0.00,
  `education_cess` decimal(15,2) DEFAULT 0.00,
  `interest` decimal(15,2) DEFAULT 0.00,
  `fee` decimal(15,2) DEFAULT 0.00,
  `total` decimal(15,2) DEFAULT 0.00,
  `minor_head` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27eq_challans`
--

LOCK TABLES `tcs_27eq_challans` WRITE;
/*!40000 ALTER TABLE `tcs_27eq_challans` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27eq_challans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27eq_collectees`
--

DROP TABLE IF EXISTS `tcs_27eq_collectees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27eq_collectees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `pan_of_collectee` varchar(20) DEFAULT NULL,
  `name_of_collectee` varchar(255) DEFAULT NULL,
  `amount_paid` decimal(15,2) DEFAULT 0.00,
  `tax_collected` decimal(15,2) DEFAULT 0.00,
  `tax_deposited` decimal(15,2) DEFAULT 0.00,
  `date_of_collection` date DEFAULT NULL,
  `section_code` varchar(20) DEFAULT NULL,
  `rate_of_collection` decimal(5,2) DEFAULT 0.00,
  `remark_code` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27eq_collectees`
--

LOCK TABLES `tcs_27eq_collectees` WRITE;
/*!40000 ALTER TABLE `tcs_27eq_collectees` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27eq_collectees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27eq_returns`
--

DROP TABLE IF EXISTS `tcs_27eq_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27eq_returns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tan` varchar(20) NOT NULL,
  `financial_year` varchar(10) NOT NULL,
  `quarter` varchar(5) DEFAULT NULL,
  `pan_of_collector` varchar(20) NOT NULL,
  `type_of_collector` varchar(50) NOT NULL,
  `collector_name` varchar(255) NOT NULL,
  `flat_no` varchar(100) DEFAULT NULL,
  `premises_name` varchar(255) DEFAULT NULL,
  `road_street` varchar(255) DEFAULT NULL,
  `area` varchar(255) DEFAULT NULL,
  `town` varchar(255) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `pin_code` varchar(20) DEFAULT NULL,
  `mobile_no` varchar(20) DEFAULT NULL,
  `alternate_mobile` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `alternate_email` varchar(100) DEFAULT NULL,
  `responsible_person_name` varchar(255) NOT NULL,
  `responsible_person_pan` varchar(20) DEFAULT NULL,
  `responsible_person_designation` varchar(100) DEFAULT NULL,
  `responsible_person_flat_no` varchar(100) DEFAULT NULL,
  `responsible_person_premises_name` varchar(255) DEFAULT NULL,
  `responsible_person_road_street` varchar(255) DEFAULT NULL,
  `responsible_person_area` varchar(255) DEFAULT NULL,
  `responsible_person_town` varchar(255) DEFAULT NULL,
  `responsible_person_state` varchar(100) DEFAULT NULL,
  `responsible_person_pin_code` varchar(20) DEFAULT NULL,
  `responsible_person_mobile_no` varchar(20) DEFAULT NULL,
  `responsible_person_alternate_mobile` varchar(20) DEFAULT NULL,
  `responsible_person_email` varchar(100) DEFAULT NULL,
  `verification_capacity` enum('Collector','Authorized Representative') NOT NULL,
  `verification_place` varchar(100) NOT NULL,
  `verification_date` date NOT NULL,
  `verification_full_name` varchar(255) NOT NULL,
  `verification_designation` varchar(100) NOT NULL,
  `verification_signature` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27eq_returns`
--

LOCK TABLES `tcs_27eq_returns` WRITE;
/*!40000 ALTER TABLE `tcs_27eq_returns` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27eq_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27q_challans`
--

DROP TABLE IF EXISTS `tcs_27q_challans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27q_challans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `bsr_code` varchar(20) DEFAULT NULL,
  `date_of_deposit` date NOT NULL,
  `challan_serial_no` varchar(50) DEFAULT NULL,
  `tax` decimal(15,2) DEFAULT 0.00,
  `surcharge` decimal(15,2) DEFAULT 0.00,
  `education_cess` decimal(15,2) DEFAULT 0.00,
  `interest` decimal(15,2) DEFAULT 0.00,
  `fee` decimal(15,2) DEFAULT 0.00,
  `total` decimal(15,2) DEFAULT 0.00,
  `minor_head` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27q_challans`
--

LOCK TABLES `tcs_27q_challans` WRITE;
/*!40000 ALTER TABLE `tcs_27q_challans` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27q_challans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27q_collectees`
--

DROP TABLE IF EXISTS `tcs_27q_collectees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27q_collectees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `pan_of_collectee` varchar(20) DEFAULT NULL,
  `name_of_collectee` varchar(255) DEFAULT NULL,
  `amount_paid` decimal(15,2) DEFAULT 0.00,
  `tax_collected` decimal(15,2) DEFAULT 0.00,
  `tax_deposited` decimal(15,2) DEFAULT 0.00,
  `date_of_collection` date DEFAULT NULL,
  `section_code` varchar(20) DEFAULT NULL,
  `rate_of_collection` decimal(5,2) DEFAULT 0.00,
  `remark_code` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27q_collectees`
--

LOCK TABLES `tcs_27q_collectees` WRITE;
/*!40000 ALTER TABLE `tcs_27q_collectees` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27q_collectees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tcs_27q_returns`
--

DROP TABLE IF EXISTS `tcs_27q_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tcs_27q_returns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tan` varchar(20) NOT NULL,
  `financial_year` varchar(10) NOT NULL,
  `quarter` varchar(5) NOT NULL,
  `pan_of_collector` varchar(20) NOT NULL,
  `type_of_collector` varchar(50) NOT NULL,
  `collector_name` varchar(255) NOT NULL,
  `flat_no` varchar(100) DEFAULT NULL,
  `premises_name` varchar(255) DEFAULT NULL,
  `road_street` varchar(255) DEFAULT NULL,
  `area` varchar(255) DEFAULT NULL,
  `town` varchar(255) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `pin_code` varchar(20) DEFAULT NULL,
  `mobile_no` varchar(20) DEFAULT NULL,
  `alternate_mobile` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `alternate_email` varchar(100) DEFAULT NULL,
  `responsible_person_name` varchar(255) NOT NULL,
  `responsible_person_pan` varchar(20) DEFAULT NULL,
  `responsible_person_designation` varchar(100) DEFAULT NULL,
  `responsible_person_flat_no` varchar(100) DEFAULT NULL,
  `responsible_person_premises_name` varchar(255) DEFAULT NULL,
  `responsible_person_road_street` varchar(255) DEFAULT NULL,
  `responsible_person_area` varchar(255) DEFAULT NULL,
  `responsible_person_town` varchar(255) DEFAULT NULL,
  `responsible_person_state` varchar(100) DEFAULT NULL,
  `responsible_person_pin_code` varchar(20) DEFAULT NULL,
  `responsible_person_mobile_no` varchar(20) DEFAULT NULL,
  `responsible_person_alternate_mobile` varchar(20) DEFAULT NULL,
  `responsible_person_email` varchar(100) DEFAULT NULL,
  `verification_capacity` enum('Collector','Authorized Representative') NOT NULL,
  `verification_place` varchar(100) NOT NULL,
  `verification_date` date NOT NULL,
  `verification_full_name` varchar(255) NOT NULL,
  `verification_designation` varchar(100) NOT NULL,
  `verification_signature` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tcs_27q_returns`
--

LOCK TABLES `tcs_27q_returns` WRITE;
/*!40000 ALTER TABLE `tcs_27q_returns` DISABLE KEYS */;
/*!40000 ALTER TABLE `tcs_27q_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_24q_employee_salary_details`
--

DROP TABLE IF EXISTS `tds_24q_employee_salary_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_24q_employee_salary_details` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `sr_no` int(11) NOT NULL,
  `name_of_employee` varchar(255) NOT NULL,
  `pan_of_employee` varchar(20) NOT NULL,
  `employee_reference_no` varchar(100) DEFAULT NULL,
  `address_of_employee` text DEFAULT NULL,
  `amount_of_salary_paid` decimal(15,2) NOT NULL,
  `tax_deducted` decimal(15,2) NOT NULL,
  `date_of_payment` date NOT NULL,
  `period_of_payment` varchar(50) DEFAULT NULL,
  `nature_of_payment` varchar(255) DEFAULT NULL,
  `section_under_which_deducted` varchar(20) NOT NULL,
  `rate_of_tds` decimal(5,2) NOT NULL,
  `certificate_no` varchar(100) DEFAULT NULL,
  `quarter_in_which_amount_paid` varchar(10) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_24q_employee_salary_details`
--

LOCK TABLES `tds_24q_employee_salary_details` WRITE;
/*!40000 ALTER TABLE `tds_24q_employee_salary_details` DISABLE KEYS */;
/*!40000 ALTER TABLE `tds_24q_employee_salary_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_24q_returns`
--

DROP TABLE IF EXISTS `tds_24q_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_24q_returns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tax_deduction_account_no` varchar(20) NOT NULL,
  `permanent_account_no` varchar(20) NOT NULL,
  `financial_year` varchar(10) NOT NULL,
  `assessment_year` varchar(10) NOT NULL,
  `has_statement_filed_earlier` enum('Yes','No') NOT NULL,
  `provisional_receipt_no` varchar(50) DEFAULT NULL,
  `deductor_name` varchar(255) NOT NULL,
  `deductor_type` varchar(50) NOT NULL,
  `branch_division` varchar(100) DEFAULT NULL,
  `deductor_flat_no` varchar(100) DEFAULT NULL,
  `deductor_name_of_premises_building` varchar(255) DEFAULT NULL,
  `deductor_road_street_lane` varchar(255) DEFAULT NULL,
  `deductor_area_location` varchar(255) DEFAULT NULL,
  `deductor_town_city_district` varchar(255) NOT NULL,
  `deductor_state` varchar(100) NOT NULL,
  `deductor_pin_code` varchar(10) NOT NULL,
  `deductor_telephone_no` varchar(20) DEFAULT NULL,
  `deductor_email` varchar(100) NOT NULL,
  `responsible_person_name` varchar(255) NOT NULL,
  `responsible_person_flat_no` varchar(100) DEFAULT NULL,
  `responsible_person_name_of_premises_building` varchar(255) DEFAULT NULL,
  `responsible_person_road_street_lane` varchar(255) DEFAULT NULL,
  `responsible_person_area_location` varchar(255) DEFAULT NULL,
  `responsible_person_town_city_district` varchar(255) NOT NULL,
  `responsible_person_state` varchar(100) NOT NULL,
  `responsible_person_pin_code` varchar(10) NOT NULL,
  `responsible_person_telephone_no` varchar(20) DEFAULT NULL,
  `responsible_person_email` varchar(100) NOT NULL,
  `verification_place` varchar(100) NOT NULL,
  `verification_date` date NOT NULL,
  `verification_name_of_person_responsible` varchar(255) NOT NULL,
  `verification_designation` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_24q_returns`
--

LOCK TABLES `tds_24q_returns` WRITE;
/*!40000 ALTER TABLE `tds_24q_returns` DISABLE KEYS */;
/*!40000 ALTER TABLE `tds_24q_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_24q_tax_details`
--

DROP TABLE IF EXISTS `tds_24q_tax_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_24q_tax_details` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `sr_no` int(11) NOT NULL,
  `tds` decimal(15,2) NOT NULL,
  `surcharge` decimal(15,2) DEFAULT 0.00,
  `education_cess` decimal(15,2) DEFAULT 0.00,
  `interest` decimal(15,2) DEFAULT 0.00,
  `others` decimal(15,2) DEFAULT 0.00,
  `total_tax_deposited` decimal(15,2) NOT NULL,
  `cheque_dd` varchar(50) DEFAULT NULL,
  `bsr_code` varchar(10) DEFAULT NULL,
  `date_on_which_tax_deposited` date NOT NULL,
  `transfer_voucher_challan_serial_no` varchar(50) DEFAULT NULL,
  `whether_tds_deposited_by_book_entry` enum('Yes','No') NOT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_24q_tax_details`
--

LOCK TABLES `tds_24q_tax_details` WRITE;
/*!40000 ALTER TABLE `tds_24q_tax_details` DISABLE KEYS */;
/*!40000 ALTER TABLE `tds_24q_tax_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_26q_challans`
--

DROP TABLE IF EXISTS `tds_26q_challans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_26q_challans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `bsr_code` varchar(20) NOT NULL,
  `date_of_deposit` date NOT NULL,
  `challan_serial_no` varchar(50) NOT NULL,
  `tax` decimal(15,2) NOT NULL DEFAULT 0.00,
  `surcharge` decimal(15,2) NOT NULL DEFAULT 0.00,
  `education_cess` decimal(15,2) NOT NULL DEFAULT 0.00,
  `other_charges` decimal(15,2) NOT NULL DEFAULT 0.00,
  `interest` decimal(15,2) NOT NULL DEFAULT 0.00,
  `penalty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `fee` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `transfer_voucher_no` varchar(50) DEFAULT NULL,
  `status` enum('Deposited','Book Adjustment') NOT NULL DEFAULT 'Deposited',
  `company_id` int(11) DEFAULT NULL,
  `last_bsr_code` varchar(20) DEFAULT NULL,
  `last_date_of_deposit` date DEFAULT NULL,
  `last_challan_serial_no` varchar(50) DEFAULT NULL,
  `last_total_tax_deposited` decimal(15,2) DEFAULT 0.00,
  `update_mode` varchar(20) DEFAULT 'Add',
  `section_code` varchar(20) DEFAULT '94C',
  `interest_allocated` decimal(15,2) DEFAULT 0.00,
  `minor_head` varchar(20) DEFAULT '200',
  `challan_balance` decimal(15,2) DEFAULT 0.00,
  `cheque_dd_no` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_26q_challans`
--

LOCK TABLES `tds_26q_challans` WRITE;
/*!40000 ALTER TABLE `tds_26q_challans` DISABLE KEYS */;
INSERT INTO `tds_26q_challans` VALUES
(8,0,1,'2222222','2026-06-04','11111',11.00,11.00,11.00,111.00,11.00,1.00,11.00,56.00,NULL,'Deposited',1,'2222222','2026-06-04','11111',11.00,'Add','193',111.00,'200',111.00,'11'),
(9,0,2,'3333333','2026-06-04','22222',222.00,22.00,22.00,22.00,22.00,22.00,22.00,332.00,NULL,'Deposited',1,'3333333','2026-06-04','22222',22.00,'Add','94C',1222.00,'200',2222.00,'22'),
(10,0,3,'4444444','2026-06-05','44444',44.00,44.00,44.00,440.00,44.00,44.00,44.00,264.00,NULL,'Deposited',1,'4444444','2026-06-05','44444',44.00,'Add','94C',444.00,'200',444.00,'44');
/*!40000 ALTER TABLE `tds_26q_challans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_26q_deductees`
--

DROP TABLE IF EXISTS `tds_26q_deductees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_26q_deductees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `return_id` int(11) NOT NULL,
  `serial_no` int(11) NOT NULL,
  `pan_of_deductee` varchar(20) NOT NULL,
  `name_of_deductee` varchar(255) NOT NULL,
  `amount_paid` decimal(15,2) NOT NULL DEFAULT 0.00,
  `tax_deducted` decimal(15,2) NOT NULL DEFAULT 0.00,
  `tax_deposited` decimal(15,2) NOT NULL DEFAULT 0.00,
  `date_of_payment` date NOT NULL,
  `nature_of_payment` varchar(255) DEFAULT NULL,
  `section_deducted` varchar(20) NOT NULL,
  `rate_of_deduction` decimal(5,2) NOT NULL DEFAULT 0.00,
  `certificate_no` varchar(50) DEFAULT NULL,
  `date_of_certificate` date DEFAULT NULL,
  `amount_paid_credited` decimal(15,2) DEFAULT 0.00,
  `gst_no` varchar(20) DEFAULT NULL,
  `remark_code` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `return_id` (`return_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_26q_deductees`
--

LOCK TABLES `tds_26q_deductees` WRITE;
/*!40000 ALTER TABLE `tds_26q_deductees` DISABLE KEYS */;
/*!40000 ALTER TABLE `tds_26q_deductees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tds_26q_returns`
--

DROP TABLE IF EXISTS `tds_26q_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tds_26q_returns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tan` varchar(20) NOT NULL,
  `assessment_year` varchar(10) NOT NULL,
  `pan_of_deductor` varchar(20) NOT NULL,
  `deductor_category` varchar(50) NOT NULL,
  `deductor_name` varchar(255) NOT NULL,
  `branch_serial_no` varchar(50) DEFAULT NULL,
  `deductor_flat_no` varchar(100) DEFAULT NULL,
  `deductor_premises_name` varchar(255) DEFAULT NULL,
  `deductor_road_street` varchar(255) DEFAULT NULL,
  `deductor_area` varchar(255) DEFAULT NULL,
  `deductor_town_city` varchar(255) DEFAULT NULL,
  `deductor_state` varchar(100) DEFAULT NULL,
  `deductor_country` varchar(100) DEFAULT NULL,
  `deductor_pin_code` varchar(20) DEFAULT NULL,
  `deductor_std_code` varchar(20) DEFAULT NULL,
  `deductor_telephone` varchar(20) DEFAULT NULL,
  `deductor_email` varchar(100) DEFAULT NULL,
  `resp_status` varchar(50) DEFAULT NULL,
  `resp_designation` varchar(100) DEFAULT NULL,
  `resp_name` varchar(255) DEFAULT NULL,
  `resp_father_name` varchar(255) DEFAULT NULL,
  `resp_pan` varchar(20) DEFAULT NULL,
  `verification_capacity` varchar(50) DEFAULT NULL,
  `verification_place` varchar(100) DEFAULT NULL,
  `verification_date` date DEFAULT NULL,
  `verification_full_name` varchar(255) DEFAULT NULL,
  `verification_designation` varchar(100) DEFAULT NULL,
  `verification_signature` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tds_26q_returns`
--

LOCK TABLES `tds_26q_returns` WRITE;
/*!40000 ALTER TABLE `tds_26q_returns` DISABLE KEYS */;
INSERT INTO `tds_26q_returns` VALUES
(4,'ABCDE1234G','2026-27','BDAPP6208H','Individual/HUF','ApnoTax solutions',NULL,'vigyan vihar colony near hawai adda dhanbad','','','','','JH','India','826004','','1234567890','arvind12601@gmail.com','Deductor','','ApnoTax solutions','','BDAPP6208H','Deductor','','2026-06-05','','','','2026-06-05 05:25:07');
/*!40000 ALTER TABLE `tds_26q_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tracking_sub_attributes`
--

DROP TABLE IF EXISTS `tracking_sub_attributes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `tracking_sub_attributes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `tracking_id` int(11) NOT NULL,
  `sub_attribute_id` int(11) NOT NULL,
  `sub_attribute_value` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tracking_sub_attributes`
--

LOCK TABLES `tracking_sub_attributes` WRITE;
/*!40000 ALTER TABLE `tracking_sub_attributes` DISABLE KEYS */;
INSERT INTO `tracking_sub_attributes` VALUES
(14,10,9,'54555523');
/*!40000 ALTER TABLE `tracking_sub_attributes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(191) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('employee','ca','ca_employee','new_ca','company_user','super_admin','accountant') NOT NULL,
  `source_table` varchar(50) NOT NULL,
  `source_id` int(11) NOT NULL,
  `status` varchar(50) DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_source` (`source_table`,`source_id`)
) ENGINE=InnoDB AUTO_INCREMENT=201 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES
(1,'arvind12601@gmail.com','$2b$10$o0kxC43BqdN3ep1E5s25f.KnTA.rXecbiN2V2uERTVQv3Ki3N/uxm','employee','tbemployees',1,'active','2026-10-13 16:53:03','2026-10-14 15:16:12'),
(7,'admin@apnabook.com','$2b$10$lNFCN1f9VP0foEsT73.afusVVxsofFimxX1jJOxYc3hvyAwWBvXQi','super_admin','tbadmin',1,'active','2026-10-13 16:53:03','2026-10-13 16:53:03'),
(89,'p@gmail.com','$2b$10$a3AzN9fMAgeDa8NfJ8F2s.vJemxXRdKEhswqvjIezOZKtPEL57nIy','new_ca','ca_users',10,'active','2026-10-13 17:16:32','2026-10-13 17:16:32'),
(125,'usera_1791990949018@test.com','$2b$10$EmMh34WvA6bUqDZylkHr6.Y/S7vud4CDNnfNqzRmjBkVMNGDrvsC6','employee','tbemployees',74,'active','2026-10-14 15:15:49','2026-10-14 15:15:49'),
(126,'userb_1791990949018@test.com','$2b$10$uFrRiTBSzEM.I98oYRBfiumhJlwFPHSJEDoVPjSWPVY2nye8FlsAa','employee','tbemployees',75,'active','2026-10-14 15:15:49','2026-10-14 15:15:49'),
(127,'userc_1791990949018@test.com','$2b$10$3MKKCkVxeIsIQYnuwmzWHOTHBAZOuS6qnoCAO7oBGIHg86alV4AQK','employee','tbemployees',76,'active','2026-10-14 15:15:50','2026-10-14 15:15:50'),
(128,'conc1_1791990950766@test.com','$2b$10$kjg1MQcz/raEu1dKJ.aDce62r8ZXvPqi3ioxh./5qPqITn9mm5zGi','employee','tbemployees',77,'active','2026-10-14 15:15:51','2026-10-14 15:15:51'),
(129,'conc2_1791990950766@test.com','$2b$10$kD05TGGXDOeDGPl45nbZfOixvx32kdYcxW33HSqnpPaBo.cGFhwt6','employee','tbemployees',78,'active','2026-10-14 15:15:51','2026-10-14 15:15:51'),
(130,'conc3_1791990950766@test.com','$2b$10$zAiM8zIg2hAuVVYxq7dEU.mxbAKNO75QaeETORauyjP9luJ.AU.MC','employee','tbemployees',79,'active','2026-10-14 15:15:51','2026-10-14 15:15:51'),
(132,'usera_1791991071718@test.com','$2b$10$/xSxXh.mE1PwdnUdkxmhG.iLEJoVjbrDavwA5Dw4ROXJQtafAQfzK','employee','tbemployees',81,'active','2026-10-14 15:17:52','2026-10-14 15:17:52'),
(133,'userb_1791991071718@test.com','$2b$10$tIvPOMdvbwjvLy4Uan.iN.b14vyA6gt0cmyTiXMB8HPN4B8PMd.B.','employee','tbemployees',82,'active','2026-10-14 15:17:52','2026-10-14 15:17:52'),
(134,'userc_1791991071718@test.com','$2b$10$lFKJ1XRc.gTMqIw6UF9q2OlAs57szMbjEmxMRtnLxDQAV47Y7BzQi','employee','tbemployees',83,'active','2026-10-14 15:17:53','2026-10-14 15:17:53'),
(135,'conc1_1791991074925@test.com','$2b$10$GrOqNVfx7QvE0o8IgCQr0O3TaauYXer9QM/kvu4UNRn2ZA0NSrbai','employee','tbemployees',84,'active','2026-10-14 15:17:55','2026-10-14 15:17:55'),
(136,'conc2_1791991074925@test.com','$2b$10$ZMbNrl3XR7lBwTmEx9MsWej4JyUn.YVUSVKnRl/DhfHvvIOmZ7inm','employee','tbemployees',85,'active','2026-10-14 15:17:55','2026-10-14 15:17:55'),
(137,'conc3_1791991074925@test.com','$2b$10$ET5r.djacKDfUlBEzLOLmubbPF3wcljhiyQZVqGuyuyv5gH3cIKvK','employee','tbemployees',86,'active','2026-10-14 15:17:55','2026-10-14 15:17:55'),
(138,'test_ca_1791991076187@example.com','$2b$10$gFP3fGrXEBVOKwSnVC2ay.PIhQToN39SJMV7o/rdoQ2fzp5JS10Ly','new_ca','ca_users',14,'active','2026-10-14 15:17:56','2026-10-14 15:17:56'),
(140,'usera_1793125823088@test.com','$2b$10$gSOKdZSABTxw0u0v2i5NcOjWVY9NpuuGQA4yX2JeTWQw5qfUI9.bS','employee','tbemployees',88,'active','2026-10-27 18:30:23','2026-10-27 18:30:23'),
(141,'userb_1793125823088@test.com','$2b$10$Ktcq6HX8dTC1kk5EVS80HOtPmEWoB.atclvWcnmk9YkecaLXSg2iy','employee','tbemployees',89,'active','2026-10-27 18:30:24','2026-10-27 18:30:24'),
(142,'userc_1793125823088@test.com','$2b$10$KpbrEHCQR2lRroHNByuYN.CHZStJwg8B1/F8cOQsr9JPHjV18Teza','employee','tbemployees',90,'active','2026-10-27 18:30:25','2026-10-27 18:30:25'),
(143,'conc2_1793125826369@test.com','$2b$10$JMBl5TEi01BgvIiYdVgGj.3HSstXh6LU1smL8dxuYV741fULvJHfi','employee','tbemployees',91,'active','2026-10-27 18:30:27','2026-10-27 18:30:27'),
(144,'conc1_1793125826369@test.com','$2b$10$NI5yVY.DoQjCEHmJOiI4EeMGJa8G/PjtgJ4ni7Y5azwyHCEIRHMBm','employee','tbemployees',92,'active','2026-10-27 18:30:27','2026-10-27 18:30:27'),
(145,'conc3_1793125826369@test.com','$2b$10$C60x76ObBdWxL8ifhoWqeeIMWiqSgiYx72qs.qwegMGgC5qfiKpnq','employee','tbemployees',93,'active','2026-10-27 18:30:27','2026-10-27 18:30:27'),
(146,'test_ca_1793125828946@example.com','$2b$10$y1iI1eoCVx1vhz.gJPVk5uRooME2Pawwg0OvjXh4Gig4IqE6EVCye','new_ca','ca_users',15,'active','2026-10-27 18:30:29','2026-10-27 18:30:29'),
(148,'usera_1793125967458@test.com','$2b$10$SU.JumXAuK4YhTXRuafBPuNir7ywpgSDTGkPyeQemEjkjSkaLiAs2','employee','tbemployees',95,'active','2026-10-27 18:32:48','2026-10-27 18:32:48'),
(149,'userb_1793125967458@test.com','$2b$10$gboBvawysbq5LrCCs5VJOOIH6rDzd5/B6rQjcO6B14fJ4TfC0TJFO','employee','tbemployees',96,'active','2026-10-27 18:32:48','2026-10-27 18:32:48'),
(150,'userc_1793125967458@test.com','$2b$10$VgP.jquF31Htw5P3GNYSWu.omzlmyE1S6KyIw//PepTTpY7WEkYpO','employee','tbemployees',97,'active','2026-10-27 18:32:49','2026-10-27 18:32:49'),
(151,'conc1_1793125970562@test.com','$2b$10$As321ml0EDMQwM1M/Z55OeKGAUuaZPM.MafIbdOSdXDBhf4x0Ng6q','employee','tbemployees',98,'active','2026-10-27 18:32:51','2026-10-27 18:32:51'),
(152,'conc2_1793125970562@test.com','$2b$10$uk/jzgitmbylfC8ZCt8Quu6z19LQo8Y6apjiz373QiSz88i4pW1Pe','employee','tbemployees',99,'active','2026-10-27 18:32:51','2026-10-27 18:32:51'),
(153,'conc3_1793125970562@test.com','$2b$10$Ikq7jqQF3xhliyUERMudEOKTLKGDO7wHECfEuFxIsykYvBrHGvoN2','employee','tbemployees',100,'active','2026-10-27 18:32:51','2026-10-27 18:32:51'),
(154,'test_ca_1793125972966@example.com','$2b$10$NbtBGuKafQEdpxp.cpucf.PUPZ3yn9xsS82rxG2A0lJGDZlVaIv8C','new_ca','ca_users',16,'active','2026-10-27 18:32:53','2026-10-27 18:32:53'),
(167,'usera_1793126414251@test.com','$2b$10$pbjNbMMGoXR1OtFQi8rA3OvemkqRrxLugMCYgsEnHyJNGzjRRsTu2','employee','tbemployees',102,'active','2026-10-27 18:40:15','2026-10-27 18:40:15'),
(168,'userb_1793126414251@test.com','$2b$10$ZEr7fwAR4ZkNZCSX.ahH/e67zUXoBb1fdVGo7geGb8soZHkd7BIUC','employee','tbemployees',103,'active','2026-10-27 18:40:15','2026-10-27 18:40:15'),
(170,'userc_1793126414252@test.com','$2b$10$stHVggM2Y1TYBQHpTUGOYegWJp2S9IJQfPvupozAIpI3FBIE9bFDq','employee','tbemployees',104,'active','2026-10-27 18:40:16','2026-10-27 18:40:16'),
(172,'conc1_1793126418169@test.com','$2b$10$mZ3b6auS5QalsKVcVgSWI.lcssV2UHf4XqEbXYo7PxWcaqO.swB/K','employee','tbemployees',105,'active','2026-10-27 18:40:18','2026-10-27 18:40:18'),
(174,'conc2_1793126418169@test.com','$2b$10$OeF7P9IPT9a2G0CLFUFep.BcBw1XIprWawEq4NcvTWOqPt56XQIZi','employee','tbemployees',106,'active','2026-10-27 18:40:19','2026-10-27 18:40:19'),
(175,'conc3_1793126418169@test.com','$2b$10$DxPwkvh.Y6Q31YStd48Br.pAkmao9l2CK1N38kDYIDJmEltMHTKBe','employee','tbemployees',107,'active','2026-10-27 18:40:19','2026-10-27 18:40:19'),
(176,'test_ca_1793126420674@example.com','$2b$10$MsMDf9LL1AhaG8UE5yvPXO6JHpSPlu7.uOZigDwuT.sj5RKIoRriy','new_ca','ca_users',17,'active','2026-10-27 18:40:21','2026-10-27 18:40:21'),
(178,'a@gmail.com','$2b$10$SgI0jey86Ek1jBNhMdkB3e8oV/.Pc/BpIxH2Usz3IwLPFcxwN6J1a','accountant','tbca',14,'active','2026-10-27 18:48:09','2026-11-05 16:02:52'),
(180,'account@gmail.com','$2b$10$Uxh31FTF00R0eZb9i8TNmunC8z.aMg4qL6rWan9d9rdQlevV2QiCa','company_user','tbusers',8,'active','2026-10-29 15:35:37','2026-10-29 15:35:37'),
(181,'ayushsingh0455@gmail.com','$2b$10$CW7EigzVRgBRiAj3ILFiG.MOwp6Y6ygJtvKAxAdXbnfMbqxzPlfeC','employee','tbemployees',109,'active','2026-10-30 17:05:06','2026-10-30 17:05:06'),
(190,'k@gmail.com','$2b$10$zxhg8eJenK1dOQyi8h1FF.H/FHSdIDx55.0OXurAOd8ngm88RvRTi','accountant','tbca',19,'active','2026-11-25 17:51:01','2026-11-25 17:51:01'),
(192,'usera_1795796330775@test.com','$2b$10$PuaPKSxtc31B595wZBxVBe9ZKAhcbnD.BbBc2e5JPTKVRuaLvAOUe','employee','tbemployees',110,'active','2026-11-27 16:18:50','2026-11-27 16:18:50'),
(193,'userb_1795796330775@test.com','$2b$10$neiMdd7Nllt4FNGZN2ySg.XWssp8WLw4hcAKnbAn.3Wb.GebxNrCS','employee','tbemployees',111,'active','2026-11-27 16:18:51','2026-11-27 16:18:51'),
(194,'userc_1795796330775@test.com','$2b$10$d2bT0MGeZMBRk77MEPfh..mze9I04/M2rOhUuxbBRTvG9VyJOqA32','employee','tbemployees',112,'active','2026-11-27 16:18:51','2026-11-27 16:18:51'),
(196,'conc1_1795796331501@test.com','$2b$10$A5cuhVqavzryjT9JZZ2s8ek7Ky7Kr9BbR9/ohs.ihzUyF7fZo82CK','employee','tbemployees',113,'active','2026-11-27 16:18:51','2026-11-27 16:18:51'),
(197,'conc2_1795796331501@test.com','$2b$10$S4DEZUPwQ3CVTCCSethjQOGaeyrkJi5/JPxZcBCh5Zj5ctf9Gtzn6','employee','tbemployees',114,'active','2026-11-27 16:18:51','2026-11-27 16:18:51'),
(198,'conc3_1795796331501@test.com','$2b$10$0ZGSLvkOkudZRdG0XLK9Eu/.Rsv9p6CzsBpzo8kZiwzu7L4UUYNAO','employee','tbemployees',115,'active','2026-11-27 16:18:51','2026-11-27 16:18:51'),
(199,'test_ca_1795796331954@example.com','$2b$10$atd4nGGDtIXnOfqjcASYeOzvOHb1.y.TkP4tvsGO9jro6a9pGLbbm','new_ca','ca_users',18,'active','2026-11-27 16:18:52','2026-11-27 16:18:52');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_entries`
--

DROP TABLE IF EXISTS `voucher_entries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_entries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `ledger_id` int(11) DEFAULT NULL,
  `amount` decimal(10,2) DEFAULT NULL,
  `entry_type` enum('debit','credit') DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `bank_name` varchar(255) DEFAULT NULL,
  `cheque_number` varchar(255) DEFAULT NULL,
  `cost_centre_id` int(11) DEFAULT NULL,
  `item_id` int(11) DEFAULT NULL,
  `ledger_name` varchar(255) DEFAULT NULL,
  `voucher_type` varchar(50) DEFAULT 'accounting',
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3359 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_entries`
--

LOCK TABLES `voucher_entries` WRITE;
/*!40000 ALTER TABLE `voucher_entries` DISABLE KEYS */;
INSERT INTO `voucher_entries` VALUES
(3231,539,54,9000.00,'debit',NULL,NULL,NULL,NULL,NULL,NULL,'payment'),
(3232,539,20,9000.00,'credit',NULL,NULL,NULL,NULL,NULL,NULL,'payment'),
(3273,551,123,240000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3274,551,21,240000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3277,553,125,5931.00,'debit',NULL,NULL,NULL,NULL,NULL,'Int.Coll','payment'),
(3278,553,21,5931.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3281,555,127,400000.00,'debit',NULL,NULL,NULL,NULL,NULL,'MANOHAR SINGH','payment'),
(3282,555,21,400000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3283,556,128,600000.00,'debit',NULL,NULL,NULL,NULL,NULL,'SASWAT MULTICOM','payment'),
(3284,556,21,600000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3285,557,123,600000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3286,557,21,600000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3289,559,127,600000.00,'debit',NULL,NULL,NULL,NULL,NULL,'MANOHAR SINGH','payment'),
(3290,559,21,600000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3291,560,123,500000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3292,560,21,500000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3299,564,123,20977.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3300,564,21,20977.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3301,565,132,800000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTES CORP L','payment'),
(3302,565,21,800000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3305,567,123,600000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3306,567,21,600000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3307,568,123,650000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3308,568,21,650000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3309,569,123,1000000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3310,569,21,1000000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3313,571,123,1150000.00,'debit',NULL,NULL,NULL,NULL,NULL,'NUVOCO VISTAS CORP L','payment'),
(3314,571,21,1150000.00,'credit',NULL,NULL,NULL,NULL,NULL,'HDFC Bank','payment'),
(3351,572,156,50000.00,'debit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3352,572,261,50000.00,'credit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3353,573,262,50000.00,'debit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3354,573,156,50000.00,'credit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3355,574,264,20000.00,'debit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3356,574,265,20000.00,'credit',NULL,NULL,NULL,NULL,NULL,NULL,'journal'),
(3357,575,265,35000.00,'credit',NULL,NULL,NULL,NULL,NULL,'Paramjeet kaur capital A/c','receipt'),
(3358,575,26,35000.00,'debit',NULL,NULL,NULL,NULL,NULL,'Sbi','receipt');
/*!40000 ALTER TABLE `voucher_entries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_entries_old`
--

DROP TABLE IF EXISTS `voucher_entries_old`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_entries_old` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_id` int(11) DEFAULT NULL,
  `ledger_id` int(11) DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL,
  `entry_type` enum('debit','credit') DEFAULT NULL,
  `Party_Ledger` varchar(100) DEFAULT NULL,
  `Payment_Ledger` varchar(100) DEFAULT NULL,
  `narration` varchar(100) DEFAULT NULL,
  `bank_name` varchar(255) DEFAULT NULL,
  `cheque_number` varchar(255) DEFAULT NULL,
  `cost_centre_id` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `voucher_id` (`voucher_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_entries_old`
--

LOCK TABLES `voucher_entries_old` WRITE;
/*!40000 ALTER TABLE `voucher_entries_old` DISABLE KEYS */;
/*!40000 ALTER TABLE `voucher_entries_old` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_main`
--

DROP TABLE IF EXISTS `voucher_main`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_main` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_type` varchar(255) DEFAULT NULL,
  `voucher_number` varchar(255) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `reference_no` varchar(255) DEFAULT NULL,
  `supplier_invoice_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `company_id` varchar(64) DEFAULT NULL,
  `owner_type` varchar(32) DEFAULT NULL,
  `owner_id` varchar(64) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_vmain_tenant_type_date` (`company_id`,`owner_type`,`owner_id`,`voucher_type`,`date`)
) ENGINE=InnoDB AUTO_INCREMENT=576 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_main`
--

LOCK TABLES `voucher_main` WRITE;
/*!40000 ALTER TABLE `voucher_main` DISABLE KEYS */;
INSERT INTO `voucher_main` VALUES
(539,'payment','PV/26-27/000014','2026-09-07',NULL,'454','2026-09-07',NULL,'1','employee','1'),
(551,'payment','PV/26-27/000001','2026-08-04',NULL,'2627','2026-08-04',NULL,'1','employee','1'),
(553,'payment','PV/26-27/000002','2026-08-05',NULL,NULL,'2026-08-05',NULL,'1','employee','1'),
(555,'payment','PV/26-27/000003','2026-08-10',NULL,'2630','2026-08-10',NULL,'1','employee','1'),
(556,'payment','PV/26-27/000004','2026-08-10',NULL,'2628','2026-08-10',NULL,'1','employee','1'),
(557,'payment','PV/26-27/000005','2026-08-10',NULL,'2629','2026-08-10',NULL,'1','employee','1'),
(559,'payment','PV/26-27/000006','2026-08-11',NULL,'2631','2026-08-11',NULL,'1','employee','1'),
(560,'payment','PV/26-27/000007','2026-08-12',NULL,'2632','2026-08-12',NULL,'1','employee','1'),
(564,'payment','PV/26-27/000008','2026-08-19',NULL,'2634','2026-08-19',NULL,'1','employee','1'),
(565,'payment','PV/26-27/000009','2026-08-19',NULL,'2633','2026-08-19',NULL,'1','employee','1'),
(567,'payment','PV/26-27/000010','2026-08-24',NULL,'2635','2026-08-24',NULL,'1','employee','1'),
(568,'payment','PV/26-27/000011','2026-08-25',NULL,'2636','2026-08-25',NULL,'1','employee','1'),
(569,'payment','PV/26-27/000012','2026-08-27',NULL,'2637','2026-08-27',NULL,'1','employee','1'),
(571,'payment','PV/26-27/000013','2026-08-31',NULL,'2638','2026-08-31',NULL,'1','employee','1'),
(572,'journal','JV/26-27/000001','2026-11-27',NULL,NULL,'2026-11-28',NULL,'1','employee','1'),
(573,'journal','JV/26-27/000002','2026-11-28',NULL,'3reg','2026-11-28',NULL,'1','employee','1'),
(574,'journal','JV/26-27/000003','2026-12-04',NULL,'1','2026-12-04',NULL,'1','employee','1'),
(575,'receipt','RV/26-27/000001','2026-12-04',NULL,'1','2026-12-04',NULL,'1','employee','1');
/*!40000 ALTER TABLE `voucher_main` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_main_old`
--

DROP TABLE IF EXISTS `voucher_main_old`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_main_old` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `voucher_type` enum('payment','receipt','contra','journal','sales','purchase','credit-note','debit-note','delivery-note','stock-journal') DEFAULT NULL,
  `voucher_number` varchar(50) DEFAULT NULL,
  `date` date DEFAULT NULL,
  `narration` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_main_old`
--

LOCK TABLES `voucher_main_old` WRITE;
/*!40000 ALTER TABLE `voucher_main_old` DISABLE KEYS */;
/*!40000 ALTER TABLE `voucher_main_old` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_sequences`
--

DROP TABLE IF EXISTS `voucher_sequences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_sequences` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `company_id` bigint(20) NOT NULL,
  `owner_type` varchar(50) NOT NULL,
  `owner_id` bigint(20) NOT NULL,
  `voucher_type` varchar(50) NOT NULL,
  `financial_year` varchar(9) NOT NULL,
  `month` tinyint(4) NOT NULL,
  `current_no` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_voucher_seq` (`company_id`,`owner_type`,`owner_id`,`voucher_type`,`financial_year`,`month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_sequences`
--

LOCK TABLES `voucher_sequences` WRITE;
/*!40000 ALTER TABLE `voucher_sequences` DISABLE KEYS */;
/*!40000 ALTER TABLE `voucher_sequences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `voucher_types`
--

DROP TABLE IF EXISTS `voucher_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `voucher_types` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` enum('payment','receipt','contra','journal','sales','purchase','credit-note','debit-note','delivery-note','sales-order','purchase-order','quotation','stock-journal','manufacturing-journal','physical-stock','stock-transfer','memorandum','rejection-out','rejection-in') NOT NULL,
  `abbreviation` varchar(4) NOT NULL,
  `numbering_method` enum('automatic','manual') NOT NULL DEFAULT 'automatic',
  `use_common_narration` tinyint(1) DEFAULT 0,
  `print_after_saving` tinyint(1) DEFAULT 0,
  `use_effective_dates` tinyint(1) DEFAULT 0,
  `make_optional_default` tinyint(1) DEFAULT 0,
  `restart_numbering_applicable` tinyint(1) DEFAULT 0,
  `restart_numbering_starting_number` int(11) DEFAULT 1,
  `restart_numbering_particulars` varchar(255) DEFAULT '',
  `prefix_details_applicable` tinyint(1) DEFAULT 0,
  `prefix_details_particulars` varchar(255) DEFAULT '',
  `suffix_details_applicable` tinyint(1) DEFAULT 0,
  `suffix_details_particulars` varchar(255) DEFAULT '',
  `narrations_for_each_entry` tinyint(1) DEFAULT 1,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `abbreviation` (`abbreviation`),
  KEY `idx_type` (`type`),
  KEY `idx_active` (`is_active`),
  KEY `idx_abbreviation` (`abbreviation`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `voucher_types`
--

LOCK TABLES `voucher_types` WRITE;
/*!40000 ALTER TABLE `voucher_types` DISABLE KEYS */;
/*!40000 ALTER TABLE `voucher_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'dbenegix'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-05 21:51:44
