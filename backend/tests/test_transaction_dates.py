import unittest

from pydantic import ValidationError

from schemas import DividendCreate, DividendUpdate, TradeCreate, TradeUpdate


class TransactionDateTests(unittest.TestCase):
    def test_date_validation(self):
        for model in (TradeCreate, TradeUpdate, DividendCreate, DividendUpdate):
            fields = {key: "1" for key in model.model_fields if key != "dlngymd"}
            for value in ("2024-02-29", "20240229", "2024/02/29"):
                with self.subTest(model=model.__name__, value=value):
                    self.assertEqual(model(**fields, dlngymd=value).dlngymd, "2024-02-29")
            for value in ("12345-01-01", "123450101", "123-01-01", "0000-01-01",
                          "2025-02-29", "2024-04-31", "2024-01/01", ""):
                with self.subTest(model=model.__name__, value=value):
                    with self.assertRaises(ValidationError):
                        model(**fields, dlngymd=value)
