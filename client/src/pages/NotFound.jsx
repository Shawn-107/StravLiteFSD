import { Link } from 'react-router';
import PageHeader from '../components/common/PageHeader.jsx';

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" description="There is nothing at this address." />
      <Link to="/" className="btn-primary">
        Explore routes
      </Link>
    </>
  );
}
