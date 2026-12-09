package handlers

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/labstack/echo/v4"
)

func TestPaymentReport(t *testing.T) {
	const adminPath = "/api/admin/orders/42/report-payment"
	const publicPath = "/api/v1/report-payment"
	const body = `{"order_no":"SN0001","remit_info":"00123"}`
	for _, tc := range []struct {
		name, path, body string
		status, want     int
	}{
		{"admin", adminPath, `{"remit_info":"00123"}`, 0, http.StatusOK},
		{"customer", publicPath, body, 0, http.StatusOK},
		{"incomplete", adminPath, `{"remit_info":"1234"}`, 0, http.StatusBadRequest},
		{"invalid", adminPath, `{"remit_info":"12x45"}`, 0, http.StatusBadRequest},
		{"already reported", adminPath, body, 1, http.StatusConflict},
		{"confirmed", adminPath, body, 2, http.StatusConflict},
		{"concurrent report", adminPath, body, 0, http.StatusConflict},
		{"write failure", adminPath, body, 0, http.StatusInternalServerError},
	} {
		t.Run(tc.name, func(t *testing.T) {
			mock := productDB(t)
			if tc.want != http.StatusBadRequest {
				rows := sqlmock.NewRows([]string{"id", "order_no", "status"}).AddRow(42, "SN0001", tc.status)
				if tc.path == adminPath {
					mock.ExpectQuery(`SELECT .* FROM "order" WHERE "id"=\$1`).WithArgs(42).WillReturnRows(rows)
				} else {
					mock.ExpectQuery(`SELECT .* FROM "order" WHERE .*order_no`).WithArgs("SN0001").WillReturnRows(rows)
				}
				if tc.status == 0 {
					update := mock.ExpectExec(`UPDATE "order" SET "remit_info" = \$1, "status" = \$2 WHERE .*status = \$3.*"id"=\$4`).
						WithArgs("00123", 1, 0, 42)
					switch tc.want {
					case http.StatusOK:
						update.WillReturnResult(sqlmock.NewResult(0, 1))
						mock.ExpectQuery(`SELECT .* FROM "system_config"`).WillReturnRows(sqlmock.NewRows([]string{"id"}))
					case http.StatusConflict:
						update.WillReturnResult(sqlmock.NewResult(0, 0))
					case http.StatusInternalServerError:
						update.WillReturnError(errors.New("write failed"))
					}
				}
			}
			e := echo.New()
			e.POST("/api/admin/orders/:id/report-payment", AdminReportPayment)
			e.POST(publicPath, ReportPayment)
			req := httptest.NewRequest(http.MethodPost, tc.path, strings.NewReader(tc.body))
			req.Header.Set(echo.HeaderContentType, echo.MIMEApplicationJSON)
			rec := httptest.NewRecorder()
			e.ServeHTTP(rec, req)
			if rec.Code != tc.want {
				t.Fatalf("want %d, got %d %s", tc.want, rec.Code, rec.Body)
			}
		})
	}
}
