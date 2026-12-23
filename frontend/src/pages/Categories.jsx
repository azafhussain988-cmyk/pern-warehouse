import { CrudPage } from './CrudPage';

export default function Categories() {
  return (
    <CrudPage
      title="Categories"
      singular="Category"
      endpoint="/categories"
      fields={[
        { key: 'name', label: 'Name' },
        { key: 'description', label: 'Description', long: true },
      ]}
    />
  );
}
