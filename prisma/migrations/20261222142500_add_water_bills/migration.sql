-- CreateEnum
CREATE TYPE "WaterBillKind" AS ENUM ('NORMAL', 'REPLACEMENT', 'CANCELLED', 'REVERSAL', 'ADVANCE');

-- CreateEnum
CREATE TYPE "WaterCostCategory" AS ENUM ('ADDUCTION', 'DISTRIBUTION', 'SEWERAGE', 'TREATMENT', 'SURCHARGE');

-- CreateEnum
CREATE TYPE "WaterCostKind" AS ENUM ('USAGE', 'SERVICE');

-- CreateTable
CREATE TABLE "WaterBill" (
    "id" TEXT NOT NULL,
    "homeId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "contractNumber" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "kind" "WaterBillKind" NOT NULL,
    "originalId" TEXT,
    "issueDate" DATE NOT NULL,
    "paymentDate" DATE,
    "periodStart" DATE,
    "periodEnd" DATE,
    "consumptionM3" DECIMAL(12,3),
    "previousReadingM3" DECIMAL(12,3),
    "currentReadingM3" DECIMAL(12,3),
    "readingMethod" TEXT,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "amountDue" DECIMAL(12,2),
    "consumptionAmount" DECIMAL(12,2),
    "serviceAmount" DECIMAL(12,2),
    "surchargeAmount" DECIMAL(12,2),
    "vatAmount" DECIMAL(12,2) NOT NULL,
    "creditAmount" DECIMAL(12,2),
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WaterBill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaterBillCostLine" (
    "id" TEXT NOT NULL,
    "billId" TEXT NOT NULL,
    "category" "WaterCostCategory" NOT NULL,
    "kind" "WaterCostKind" NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "block" INTEGER,
    "quantityM3" DECIMAL(12,3),
    "unitPrice" DECIMAL(12,6),
    "formula" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "vatRate" DECIMAL(5,2) NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "WaterBillCostLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WaterBill_homeId_issueDate_idx" ON "WaterBill"("homeId", "issueDate");

-- CreateIndex
CREATE INDEX "WaterBill_originalId_idx" ON "WaterBill"("originalId");

-- CreateIndex
CREATE UNIQUE INDEX "WaterBill_homeId_provider_contractNumber_invoiceNumber_key" ON "WaterBill"("homeId", "provider", "contractNumber", "invoiceNumber");

-- CreateIndex
CREATE INDEX "WaterBillCostLine_billId_idx" ON "WaterBillCostLine"("billId");

-- AddForeignKey
ALTER TABLE "WaterBill" ADD CONSTRAINT "WaterBill_homeId_fkey" FOREIGN KEY ("homeId") REFERENCES "Home"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaterBill" ADD CONSTRAINT "WaterBill_originalId_fkey" FOREIGN KEY ("originalId") REFERENCES "WaterBill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaterBillCostLine" ADD CONSTRAINT "WaterBillCostLine_billId_fkey" FOREIGN KEY ("billId") REFERENCES "WaterBill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
