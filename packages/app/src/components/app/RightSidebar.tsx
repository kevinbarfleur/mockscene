import { cn } from '@/lib/utils';
import { Tabs, TabsList, TabsTab, TabsPanel } from '@/components/ui/tabs';
import { AnnotationsPanel } from './AnnotationsPanel';
import { GlobalNotesPanel } from './GlobalNotesPanel';
import { PropertiesPanel } from './properties/PropertiesPanel';

interface RightSidebarProps {
  className?: string;
}

function RightSidebar({ className }: RightSidebarProps) {
  return (
    <aside
      className={cn(
        'flex w-80 flex-col border-l border-border bg-sidebar',
        className,
      )}
      data-testid="properties-panel"
    >
      <Tabs defaultValue="properties" className="flex flex-1 flex-col overflow-hidden">
        <TabsList className="w-full shrink-0 border-b border-border bg-sidebar px-1.5 py-1.5">
          <TabsTab value="properties" className="h-8 text-xs">
            Properties
          </TabsTab>
          <TabsTab value="annotations" className="h-8 text-xs">
            Annotations
          </TabsTab>
          <TabsTab value="notes" className="h-8 text-xs">
            Notes
          </TabsTab>
        </TabsList>
        <TabsPanel value="properties" className="flex-1 overflow-auto">
          <PropertiesPanel />
        </TabsPanel>
        <TabsPanel value="annotations" className="flex-1 overflow-auto">
          <AnnotationsPanel />
        </TabsPanel>
        <TabsPanel value="notes" className="flex-1 overflow-auto">
          <GlobalNotesPanel />
        </TabsPanel>
      </Tabs>
    </aside>
  );
}

export { RightSidebar };
