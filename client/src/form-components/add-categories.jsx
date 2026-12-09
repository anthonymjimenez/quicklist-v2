import { FormGroup, Input, Label } from "reactstrap";

const AddCategories = ({ categories, selected, setSelected }) => {
  const toggle = (id) =>
    setSelected(
      selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]
    );

  return (
    <FormGroup tag="fieldset">
      <legend className="fs-6">Quick Lists</legend>
      {categories.length === 0 && <p className="text-muted">No lists to choose from.</p>}
      {categories.map(({ _id, title }) => (
        <FormGroup check key={_id}>
          <Input
            type="checkbox"
            id={`list-${_id}`}
            checked={selected.includes(_id)}
            onChange={() => toggle(_id)}
          />
          <Label check for={`list-${_id}`}>
            {title}
          </Label>
        </FormGroup>
      ))}
    </FormGroup>
  );
};

export default AddCategories;
