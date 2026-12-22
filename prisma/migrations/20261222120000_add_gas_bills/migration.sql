-- CreateEnum
CREATE TYPE "GasCostCategory" AS ENUM ('FIXED', 'CONSUMPTION', 'HYDROCARBON_TAX', 'METER', 'VAT', 'OTHER');

-- CreateEnum
CREATE TYPE "GasRateUnit" AS ENUM ('DAY', 'KWH', 'PERCENT');

-- CreateTable
CREATE TABLE "GasBill" (
    "id" TEXT NOT NULL,
    "homeId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerKey" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "cups" TEXT,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "consumptionKwh" DECIMAL(12,3) NOT NULL,
    "volumeM3" DECIMAL(12,3),
    "conversionFactor" DECIMAL(12,6),
    "tariff" TEXT,
    "accessTariff" TEXT,
    "previousReadingM3" DECIMAL(12,3),
    "previousReadingDate" DATE,
    "previousReadingType" TEXT,
    "currentReadingM3" DECIMAL(12,3),
    "currentReadingDate" DATE,
    "currentReadingType" TEXT,
    "issueDate" DATE NOT NULL,
    "paymentDate" DATE,
    "periodStart" DATE,
    "periodEnd" DATE,
    "periodDays" INTEGER,
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GasBill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GasBillCostLine" (
    "id" TEXT NOT NULL,
    "billId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category" "GasCostCategory",
    "periodStart" DATE,
    "periodEnd" DATE,
    "quantity" DECIMAL(12,3),
    "unitPrice" DECIMAL(12,6),
    "rateUnit" "GasRateUnit",
    "position" INTEGER NOT NULL,

    CONSTRAINT "GasBillCostLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GasBill_homeId_issueDate_idx" ON "GasBill"("homeId", "issueDate");

-- CreateIndex
CREATE UNIQUE INDEX "GasBill_homeId_providerKey_invoiceNumber_key" ON "GasBill"("homeId", "providerKey", "invoiceNumber");

-- CreateIndex
CREATE INDEX "GasBillCostLine_billId_idx" ON "GasBillCostLine"("billId");

-- AddForeignKey
ALTER TABLE "GasBill" ADD CONSTRAINT "GasBill_homeId_fkey" FOREIGN KEY ("homeId") REFERENCES "Home"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GasBillCostLine" ADD CONSTRAINT "GasBillCostLine_billId_fkey" FOREIGN KEY ("billId") REFERENCES "GasBill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
