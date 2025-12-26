export type Item = {
  id: string;
  title: string;
  content: string;
};

export type Tab = {
  id: string;
  title: string;
  description: string;
  items: Item[];
};
