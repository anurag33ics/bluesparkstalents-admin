import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX, UserPlus } from "lucide-react";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Panel } from "@/components/common/panel";
import { PersonCell } from "@/components/common/person";
import { PendingRegion, QueryStateProvider } from "@/components/common/query-state";
import { AccountStatusBadge, AccountTypeBadge } from "@/components/common/status-badges";
import { Button } from "@/components/ui/button";
import { UserActions } from "@/components/users/user-actions";
import { UserFormDialog } from "@/components/users/user-form-dialog";
import { UsersToolbar } from "@/components/users/users-toolbar";
import { getCompanyOptions, getRoles, getSession, getUsers } from "@/lib/api/admin";
import { employerRoleLabels, stageLabels } from "@/lib/labels";
import { formatDate, formatRelative, fullName } from "@/lib/format";
import { flatParams, parseUserQuery } from "@/lib/query";
import { requestTime } from "@/lib/request-time";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: PageProps<"/users">) {
  const params = await searchParams;
  const query = parseUserQuery(params);
  const [session, users, roles] = await Promise.all([getSession(), getUsers(query), getRoles()]);

  const header = <PageHeader eyebrow="Manage" title="Users" description="Every candidate, employer and staff account on the platform." />;
  if (!users.ok) {
    return (
      <>
        {header}
        <ApiErrorState error={users.error} />
      </>
    );
  }

  const canManage = session.ok && session.data.permissions.includes("users.manage");
  const companies = canManage ? await getCompanyOptions() : null;
  const roleList = roles.ok ? roles.data : [];
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const now = requestTime();
  const { items, total, page, pageSize, counts } = users.data;

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Users"
        description="Every candidate, employer and staff account on the platform."
        actions={
          canManage && (
            <UserFormDialog
              mode={{ kind: "create", roles: roleList, companies: companies?.ok ? companies.data : [] }}
              trigger={
                <Button size="lg">
                  <UserPlus /> Invite user
                </Button>
              }
            />
          )
        }
      />

      <Suspense>
        <QueryStateProvider>
          <UsersToolbar counts={counts} roles={roleList.map(({ id, key, name }) => ({ id, key, name }))} />

          <PendingRegion className="mt-4">
            <Panel className="overflow-hidden">
              {items.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No users match"
                  description="Try a different search, or clear the filters to see every account."
                />
              ) : (
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-200 text-left text-[13px]">
                    <caption className="sr-only">Users, page {page}</caption>
                    <thead className="border-b border-border/70 bg-canvas text-xs text-slate-500">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold">User</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Account</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Role or details</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Joined</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Last active</th>
                        <th scope="col" className="px-3 py-3"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {items.map((user) => (
                        <tr key={user.id} className="transition-colors hover:bg-canvas/60">
                          <td className="max-w-72 px-5 py-3">
                            <PersonCell name={fullName(user)} email={user.email} href={`/users/${user.id}`} seed={user.id} />
                          </td>
                          <td className="px-3 py-3">
                            <AccountTypeBadge type={user.accountType} />
                          </td>
                          <td className="px-3 py-3 text-slate-600">
                            {user.role ? (
                              <span className="font-semibold text-ink-900">{user.role.name}</span>
                            ) : user.company ? (
                              <>
                                <span className="font-semibold text-ink-900">{user.company.name}</span>
                                {user.employerRole && <span className="text-muted-foreground"> · {employerRoleLabels[user.employerRole]}</span>}
                              </>
                            ) : user.stage ? (
                              <>Journey: {stageLabels[user.stage]}</>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <AccountStatusBadge status={user.status} />
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-slate-600">{formatDate(user.createdAt, timeZone)}</td>
                          <td className="px-3 py-3 whitespace-nowrap text-slate-600">{user.lastActiveAt ? formatRelative(user.lastActiveAt, now) : "Never"}</td>
                          <td className="px-3 py-2 text-right">
                            <UserActions user={user} roles={roleList} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <div className="mt-4">
              <Pagination path="/users" params={flatParams(params)} page={page} pageSize={pageSize} total={total} noun="users" />
            </div>
          </PendingRegion>
        </QueryStateProvider>
      </Suspense>
    </>
  );
}
