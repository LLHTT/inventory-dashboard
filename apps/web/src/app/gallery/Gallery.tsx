import { Badge, Button, PageLayout } from '../../shared/design-system/ui';
import { ComponentExamples } from './ComponentExamples';
import { TokenList } from './TokenList';

/** Every token and component variant. The target of the accessibility and visual tests. */
export function Gallery() {
  return (
    <PageLayout
      title="Design system"
      meta={
        <>
          <Badge>Synthetic examples</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="aging">Aging</Badge>
          <span className="text-sm text-accent">Accent text</span>
          <Button>Header primary</Button>
          <Button variant="secondary">Header secondary</Button>
        </>
      }
    >
      <ComponentExamples />
      <TokenList />
    </PageLayout>
  );
}
