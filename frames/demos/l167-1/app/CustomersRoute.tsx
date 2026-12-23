import { CustomersPage } from "../features/customers";
import { can, useUser } from "../features/users";

function CustomersRoute() {
  const user = useUser();
  return (
    <CustomersPage
      canWrite={can(user, "customers:write")}
      canDelete={can(user, "customers:delete")}
    />
  );
}

export default CustomersRoute;
