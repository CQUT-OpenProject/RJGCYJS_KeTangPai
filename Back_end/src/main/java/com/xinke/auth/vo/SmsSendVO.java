package com.xinke.auth.vo;

public class SmsSendVO {

    private int expireIn;
    private String debugCode;

    public SmsSendVO(int expireIn) {
        this.expireIn = expireIn;
    }

    public SmsSendVO(int expireIn, String debugCode) {
        this.expireIn = expireIn;
        this.debugCode = debugCode;
    }

    public int getExpireIn() {
        return expireIn;
    }

    public void setExpireIn(int expireIn) {
        this.expireIn = expireIn;
    }

    public String getDebugCode() {
        return debugCode;
    }

    public void setDebugCode(String debugCode) {
        this.debugCode = debugCode;
    }
}

