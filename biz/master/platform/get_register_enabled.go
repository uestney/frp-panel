package platform

import (
	"github.com/VaalaCat/frp-panel/common"
	"github.com/VaalaCat/frp-panel/pb"
	"github.com/VaalaCat/frp-panel/services/app"
	"github.com/VaalaCat/frp-panel/services/dao"
	"github.com/gin-gonic/gin"
)

func GetRegisterEnabled(appInstance app.Application) func(*gin.Context) {
	return func(c *gin.Context) {
		enableRegister := appInstance.GetConfig().App.EnableRegister

		if !enableRegister {
			appCtx := app.NewContext(c, appInstance)
			userCount, err := dao.NewQuery(appCtx).AdminCountUsers()
			if err == nil && userCount == 0 {
				enableRegister = true
			}
		}

		common.OKResp(c, &pb.GetRegisterEnabledResponse{
			Status:         &pb.Status{Code: pb.RespCode_RESP_CODE_SUCCESS, Message: "ok"},
			EnableRegister: enableRegister,
		})
	}
}
