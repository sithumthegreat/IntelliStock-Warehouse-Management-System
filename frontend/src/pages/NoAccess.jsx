
import { Link } from 'react-router-dom';
import Card from '../components/Card';
import { landingFor } from '../config/roles';
import { useRole } from '../context/RoleContext';

export default function NoAccess() {
  const { currentRole } = useRole();

  const homePage = landingFor(currentRole);

  return (
    <Card title="You don't have access to this page">
      <p className="text-[#718096]">
        Your selected role ({currentRole || 'Unknown'}) can't
        open this page. If you think this is a mistake,
        please contact an administrator.
      </p>

      <Link
        to={homePage}
        className="mt-4 inline-block rounded-lg bg-[#1677ff] px-4 py-2.5 text-xs font-bold text-white no-underline"
      >
        Go to my home page
      </Link>
    </Card>
  );
}
