import * as TabsPrimitive from '@radix-ui/react-tabs';

export const TabsList = ({ className = '', ...props }) => (
  <TabsPrimitive.List className={`tabs__list ${className}`.trim()} {...props} />
);

export const TabsTrigger = ({ className = '', ...props }) => (
  <TabsPrimitive.Trigger className={`tabs__trigger ${className}`.trim()} {...props} />
);

export const TabsContent = ({ className = '', ...props }) => (
  <TabsPrimitive.Content className={`tabs__panel ${className}`.trim()} {...props} />
);

export default function Tabs({ items = [], label = 'Sections', defaultValue, value, onValueChange, className = '' }) {
  const rootProps = value === undefined
    ? { defaultValue: defaultValue || items[0]?.value }
    : { value };

  return (
    <TabsPrimitive.Root
      className={`tabs ${className}`.trim()}
      onValueChange={onValueChange}
      {...rootProps}
    >
      <TabsList aria-label={label}>
        {items.map((item) => (
          <TabsTrigger key={item.value} value={item.value}>{item.label}</TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.value} value={item.value}>{item.content}</TabsContent>
      ))}
    </TabsPrimitive.Root>
  );
}
