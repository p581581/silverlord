package handlers

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/labstack/echo/v4"
)

func TestSettingsSavePreservesBankSettings(t *testing.T) {
	for _, tc := range []struct {
		name, body, update string
	}{
		{"dashboard", `{"manual_offset":0,"manual_ex_rate":32}`, `"manual_offset" = \$1, "manual_ex_rate" = \$2 WHERE "id"=\$3`},
		{"shipping", `{"ship_fee_711":0}`, `"ship_fee711" = \$1 WHERE "id"=\$2`},
	} {
		t.Run(tc.name, func(t *testing.T) {
			mock := productDB(t)
			mock.ExpectExec(`^UPDATE "system_config" SET ` + tc.update + `$`).WillReturnResult(sqlmock.NewResult(0, 1))
			mock.ExpectQuery(`SELECT .* FROM "system_config"`).WithArgs(int64(1)).
				WillReturnRows(sqlmock.NewRows([]string{"id", "bank_account"}).AddRow(1, "0012345678"))

			req := httptest.NewRequest(http.MethodPut, "/api/admin/config", strings.NewReader(tc.body))
			req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
			rec := httptest.NewRecorder()
			if err := AdminUpdateConfig(echo.New().NewContext(req, rec)); err != nil {
				t.Fatal(err)
			}
			if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"bank_account":"0012345678"`) {
				t.Fatalf("%d %s", rec.Code, rec.Body)
			}
		})
	}
}
