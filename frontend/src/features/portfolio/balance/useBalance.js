import { useEffect, useState } from "react";
import { balanceApi } from "./balanceApi";
import { getApiErrorMessage } from "../../../utils/apiError";
import { normalizeList } from "../../../utils/comUtils";

export default function useBalance() {
    const [balanceList, setBalanceList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        balanceApi.getBalanceList(controller.signal)
            .then(({ data }) => {
                if (!controller.signal.aborted) setBalanceList(normalizeList(data));
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setError(getApiErrorMessage(error, "잔고를 불러오지 못했습니다."));
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, []);

    return { loading, balanceList, error };
}
