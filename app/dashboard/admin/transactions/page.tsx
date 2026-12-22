import { redirect } from "next/navigation";

export default function DashboardAdminTransactionsRedirect() {
  redirect("/kp-admin/transactions");
}
