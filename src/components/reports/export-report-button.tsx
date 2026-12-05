"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { Reports } from "@/lib/types";
import { downloadCsv } from "./csv";

/** Builds the report as CSV in the browser from the data already on screen. */
export function ExportReportButton({ report }: { report: Reports }) {
  const rupees = (minor: number) => (minor / 100).toFixed(2);
  const { totals, previous } = report;

  const exportCsv = () => {
    downloadCsv(`bluespark-report-${report.range.from}-to-${report.range.to}.csv`, [
      [`Bluespark Talents platform report, ${report.range.from} to ${report.range.to} (per ${report.bucket})`],
      [],
      ["Metric", "This period", "Previous period"],
      ["New accounts", totals.registrations, previous.registrations],
      ["New candidates", totals.candidates, previous.candidates],
      ["New employer users", totals.employers, previous.employers],
      ["New companies", totals.companies, previous.companies],
      [`Revenue (${totals.revenue.currency})`, rupees(totals.revenue.amount), rupees(previous.revenue.amount)],
      ["Captured payments", totals.payments, previous.payments],
      ["Failed payments", totals.failedPayments, previous.failedPayments],
      ["Refunds", totals.refunds, previous.refunds],
      ["Verifications decided", totals.verificationsDecided, previous.verificationsDecided],
      ["Listings approved", totals.listingsApproved, previous.listingsApproved],
      ["Average review time (hours)", totals.avgReviewHours ?? "", previous.avgReviewHours ?? ""],
      [],
      ["Period start", "Candidates", "Employer users", "Staff", `Revenue (${totals.revenue.currency})`, "Payments", "Verifications decided"],
      ...report.series.map((point) => [point.date, point.candidates, point.employers, point.staff, rupees(point.revenue), point.payments, point.verifications]),
      [],
      ["Payment method", "Payments", `Amount (${totals.revenue.currency})`],
      ...report.paymentMethods.map((method) => [method.label, method.count, rupees(method.amount)]),
      [],
      ["City", "New candidates"],
      ...report.topCities.map((city) => [city.label, city.value]),
    ]);
    toast.success("Report exported", "Saved as a CSV file.");
  };

  return (
    <Button variant="outline" size="lg" onClick={exportCsv}>
      <Download /> Export CSV
    </Button>
  );
}
