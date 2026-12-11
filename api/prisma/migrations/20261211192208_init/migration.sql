-- CreateEnum
CREATE TYPE "DataRequestStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'CERTIFIED');

-- CreateEnum
CREATE TYPE "CertificateStatus" AS ENUM ('ACTIVE', 'REVOKED');

-- CreateEnum
CREATE TYPE "AuditEventType" AS ENUM ('REQUEST_CREATED', 'REQUEST_ACCEPTED', 'CERTIFICATE_ISSUED', 'CERTIFICATE_REVOKED');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('SUBJECT', 'COMPANY');

-- CreateEnum
CREATE TYPE "DataField" AS ENUM ('name', 'email', 'phone', 'address', 'purchase_history');

-- CreateTable
CREATE TABLE "subjects" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "api_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_requests" (
    "id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "status" "DataRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "scope" "DataField"[],
    "purpose" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMP(3),

    CONSTRAINT "data_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "status" "CertificateStatus" NOT NULL DEFAULT 'ACTIVE',
    "scope" "DataField"[],
    "data_ref" TEXT,
    "payload_hash" TEXT,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMP(3),

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "certificate_id" UUID,
    "type" "AuditEventType" NOT NULL,
    "actor_type" "ActorType" NOT NULL,
    "actor_id" UUID NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "subjects_email_key" ON "subjects"("email");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_api_key_key" ON "subjects"("api_key");

-- CreateIndex
CREATE UNIQUE INDEX "companies_cnpj_key" ON "companies"("cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "companies_api_key_key" ON "companies"("api_key");

-- CreateIndex
CREATE INDEX "data_requests_company_id_status_idx" ON "data_requests"("company_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "data_requests_subject_id_idempotency_key_key" ON "data_requests"("subject_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_request_id_key" ON "certificates"("request_id");

-- CreateIndex
CREATE INDEX "certificates_subject_id_status_idx" ON "certificates"("subject_id", "status");

-- CreateIndex
CREATE INDEX "audit_events_request_id_at_idx" ON "audit_events"("request_id", "at");

-- AddForeignKey
ALTER TABLE "data_requests" ADD CONSTRAINT "data_requests_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_requests" ADD CONSTRAINT "data_requests_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "data_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "data_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
