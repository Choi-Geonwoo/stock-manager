/**
 * UserInstitutionInput 화면의 사용자 인터페이스를 렌더링한다.
 */

import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select } from "../../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import "../../styles/user-institution-input.css";

function FormField({ id, label, children }) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

/**
 * 사용자별 기관 자산 입력의 검색, 등록 및 목록 화면을 렌더링한다.
 */
export default function UserInstitutionInputView({
  loading,
  inputs,
  banks,
  categories,
  searchUserId,
  setSearchUserId,
  searchBncd,
  setSearchBncd,
  searchCategory,
  setSearchCategory,
  searchRegYear,
  setSearchRegYear,
  page,
  setPage,
  totalCount,
  totalPages,
  form,
  setForm,
  editingId,
  search,
  save,
  edit,
  remove,
  resetForm,
  resetSearch,
  headers,
}) {
  const bankOptions = banks.map((bank) => ({
    value: bank.bninfr_no,
    label: bank.bnnm,
  }));
  const categoryOptions = categories.map((category) => ({
    value: category.itemCat_no,
    label: category.cat_nm,
  }));

  const renderCell = (header, row) => {
    if (header.render) {
      return header.render(row[header.key], row);
    }

    const value = row[header.key];
    if (value === null || value === undefined) {
      return "";
    }

    if (typeof value === "object") {
      console.error("UserInstitutionInput 표 셀은 객체를 렌더링할 수 없습니다.", value);
      return "";
    }

    return String(value);
  };

  const emptyRowSpan = headers.length + (edit ? 1 : 0) + (remove ? 1 : 0);

  return (
    <div className="asset-input-page space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          사용자 기관 자산 입력 관리
        </h1>
        <p className="text-sm text-muted-foreground">
          사용자별 금융기관 자산 입력 정보를 등록하고 관리합니다.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "자산 입력 수정" : "자산 입력 등록"}</CardTitle>
          <CardDescription>
            사용자와 금융기관, 항목별 자산 정보를 입력해 주세요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FormField id="asset-user-id" label="사용자 ID">
              <Input
                id="asset-user-id"
                value={form.user_id}
                onChange={(event) => setForm({ ...form, user_id: event.target.value })}
              />
            </FormField>
            <FormField id="asset-bank" label="은행·증권">
              <Select
                id="asset-bank"
                value={form.bninfr_no}
                onChange={(event) => setForm({ ...form, bninfr_no: event.target.value })}
              >
                <option value="">선택</option>
                {bankOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="asset-category" label="항목·카테고리">
              <Select
                id="asset-category"
                value={form.item_cat_no}
                onChange={(event) => setForm({ ...form, item_cat_no: event.target.value })}
              >
                <option value="">선택</option>
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="asset-input-value" label="입력값">
              <Input
                id="asset-input-value"
                value={form.input_value}
                onChange={(event) => setForm({ ...form, input_value: event.target.value })}
              />
            </FormField>
            <FormField id="asset-reg-year" label="연도">
              <Input
                id="asset-reg-year"
                type="number"
                value={form.reg_year}
                onChange={(event) => setForm({ ...form, reg_year: event.target.value })}
              />
            </FormField>
            <FormField id="asset-base-date" label="기준일자">
              <Input
                id="asset-base-date"
                type="date"
                value={form.base_date}
                onChange={(event) => setForm({ ...form, base_date: event.target.value })}
              />
            </FormField>
            <FormField id="asset-display-order" label="순서">
              <Input
                id="asset-display-order"
                type="number"
                value={form.display_order}
                onChange={(event) =>
                  setForm({ ...form, display_order: Number(event.target.value) })
                }
              />
            </FormField>
          </div>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" onClick={resetForm}>
            <RotateCcw className="size-4" />
            초기화
          </Button>
          <Button onClick={save}>
            <Save className="size-4" />
            {editingId ? "수정 저장" : "등록"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>자산 입력 검색</CardTitle>
          <CardDescription>조건을 입력해 자산 입력 목록을 검색합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FormField id="search-user-id" label="사용자 ID">
              <Input
                id="search-user-id"
                value={searchUserId}
                onChange={(event) => setSearchUserId(event.target.value)}
              />
            </FormField>
            <FormField id="search-bank" label="은행·증권">
              <Select
                id="search-bank"
                value={searchBncd}
                onChange={(event) => setSearchBncd(event.target.value)}
              >
                <option value="">전체</option>
                {bankOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="search-category" label="항목·카테고리">
              <Select
                id="search-category"
                value={searchCategory}
                onChange={(event) => setSearchCategory(event.target.value)}
              >
                <option value="">전체</option>
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField id="search-reg-year" label="연도">
              <Input
                id="search-reg-year"
                type="number"
                value={searchRegYear}
                onChange={(event) => setSearchRegYear(event.target.value)}
              />
            </FormField>
          </div>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" onClick={resetSearch}>
            <RotateCcw className="size-4" />
            초기화
          </Button>
          <Button onClick={search}>
            <Search className="size-4" />
            검색
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>자산 입력 목록</CardTitle>
            <CardDescription>총 {totalCount}건</CardDescription>
          </div>
          {totalPages > 1 && (
            <nav className="flex items-center gap-2" aria-label="목록 페이지 이동">
              <Button
                variant="outline"
                size="sm"
                aria-label="이전 페이지"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="size-4" />
                이전
              </Button>
              <span className="min-w-16 text-center text-sm text-muted-foreground">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-label="다음 페이지"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
              >
                다음
                <ChevronRight className="size-4" />
              </Button>
            </nav>
          )}
        </CardHeader>
        <CardContent>
          <Table aria-busy={loading}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {headers.map((header, index) => (
                  <TableHead key={`${header.key}_${index}`} className="whitespace-nowrap">
                    {header.label}
                  </TableHead>
                ))}
                {edit && <TableHead className="w-16 text-center">수정</TableHead>}
                {remove && <TableHead className="w-16 text-center">삭제</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {inputs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={emptyRowSpan}
                    className="h-24 text-center text-muted-foreground"
                  >
                    {loading ? (
                      <span className="inline-flex items-center gap-2">
                        <LoaderCircle className="size-4 animate-spin" />
                        목록을 불러오는 중입니다.
                      </span>
                    ) : (
                      "조회된 데이터가 없습니다."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                inputs.map((row, rowIndex) => (
                  <TableRow key={`${row.input_no ?? rowIndex}_${rowIndex}`}>
                    {headers.map((header, headerIndex) => (
                      <TableCell
                        key={`${header.key}_${headerIndex}`}
                        className="whitespace-nowrap"
                      >
                        {renderCell(header, row)}
                      </TableCell>
                    ))}
                    {edit && (
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`${row.user_id || "자산 입력"} 수정`}
                          onClick={() => edit(row)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </TableCell>
                    )}
                    {remove && (
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          aria-label={`${row.user_id || "자산 입력"} 삭제`}
                          onClick={() => remove(row.input_no)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
