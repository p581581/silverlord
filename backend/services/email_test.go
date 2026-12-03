package services

import (
	"bytes"
	"strings"
	"testing"
)

func TestConfirmationTransferInstructions(t *testing.T) {
	for _, tc := range []struct {
		name, bank, account string
		ready               bool
	}{
		{"configured", "測試銀行（000）", "0012345678", true},
		{"empty settings", "", "", false},
		{"missing account", "測試銀行（000）", "  ", false},
		{"missing bank", "", "0012345678", false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			data := OrderEmailData{BankName: tc.bank, BankAccount: tc.account, BankAccountName: "測試戶名", PaymentURL: "https://example.test/payment"}
			var body bytes.Buffer
			if err := orderConfirmTpl.Execute(&body, data); err != nil {
				t.Fatal(err)
			}
			html := body.String()
			if !strings.Contains(html, "匯款資訊") || strings.Contains(html, "向客服確認收款帳號") == tc.ready {
				t.Fatal("incorrect transfer guidance")
			}
			for _, value := range []string{"測試銀行（000）", "0012345678", "測試戶名", "48 小時內", data.PaymentURL} {
				if strings.Contains(html, value) != tc.ready {
					t.Errorf("unexpected visibility for %q", value)
				}
			}
		})
	}
}
