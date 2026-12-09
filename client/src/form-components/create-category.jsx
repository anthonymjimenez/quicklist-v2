import { FormGroup, Input, Label } from "reactstrap";

const CreateCategory = ({ setTitle, title = "" }) => (
  <FormGroup>
    <Label for="list-title">Title</Label>
    <Input
      type="text"
      id="list-title"
      placeholder="Create new quicklist"
      value={title}
      onChange={(e) => setTitle(e.target.value)}
    />
  </FormGroup>
);

export default CreateCategory;
