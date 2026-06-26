package com.xinke.auth.vo;

public class SmsSendVO {

    private int expireIn;

    public SmsSendVO(int expireIn) {
        this.expireIn = expireIn;
    }

    public int getExpireIn() {
        return expireIn;
    }

    public void setExpireIn(int expireIn) {
        this.expireIn = expireIn;
    }
}

