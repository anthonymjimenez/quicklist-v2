import { useState } from "react";
import CreateItemTab from "./create-item-tab";
import CreateCategoryTab from "./create-category-tab";
import { Nav, NavItem, NavLink, TabContent, TabPane } from "reactstrap";
import { ERROR_SCOPE, useAppState } from "../state/app-state";
import ErrorMessage from "../components/error-message";
import Loading from "../components/loading";
const CreateFormTabs = () => {
  const [activeTab, setActiveTab] = useState("1");
  const { errorFor, loading } = useAppState();

  return (
    <div>
      <Nav tabs>
        <NavItem>
          <NavLink
            className={activeTab === "1" ? "active" : ""}
            onClick={() => setActiveTab("1")}
          >
            Add Item
          </NavLink>
        </NavItem>
        <NavItem>
          <NavLink
            className={activeTab === "2" ? "active" : ""}
            onClick={() => setActiveTab("2")}
          >
            Add QuickList
          </NavLink>
        </NavItem>
      </Nav>
      <TabContent className="form-panel" activeTab={activeTab}>
        <TabPane tabId="1">
          <CreateItemTab />
        </TabPane>
        <TabPane tabId="2">
          <CreateCategoryTab />
        </TabPane>
      </TabContent>
      <div className="mt-3">
        <ErrorMessage message={errorFor(ERROR_SCOPE.ADD)} />
        <Loading loading={loading} />
      </div>
    </div>
  );
};

export default CreateFormTabs;
