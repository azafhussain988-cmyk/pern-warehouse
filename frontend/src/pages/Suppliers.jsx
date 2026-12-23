import { CrudPage } from './CrudPage';

export default function Suppliers() {
  return (
    <CrudPage
      title="Suppliers"
      singular="Supplier"
      endpoint="/suppliers"
      fields={[
        { key: 'name', label: 'Name' },
        { key: 'contact_person', label: 'Contact Person' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'address', label: 'Address', long: true },
      ]}
    />
  );
}
