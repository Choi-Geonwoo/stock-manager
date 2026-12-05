import { useUserInstitutionInput } from "../../hooks/user-institution-input/useUserInstitutionInput";
import UserInstitutionInputView from "./UserInstitutionInputView";

/** 자산 입력 화면에 필요한 데이터와 동작을 연결한다. */
export default function UserInstitutionInputPage() {
  const inputState = useUserInstitutionInput();

  return (
    <div className="admin-page-layout">
      <UserInstitutionInputView {...inputState} />
    </div>
  );
}
