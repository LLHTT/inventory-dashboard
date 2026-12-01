import { useNavigate } from 'react-router';
import { Button, PageLayout } from '../shared/design-system/ui';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <PageLayout title="Page not found">
      <p>There is nothing at this address.</p>
      <div>
        <Button onClick={() => void navigate('/')}>Go to the dashboard</Button>
      </div>
    </PageLayout>
  );
}
