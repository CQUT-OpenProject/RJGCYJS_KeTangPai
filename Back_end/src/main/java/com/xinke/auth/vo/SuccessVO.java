package com.xinke.auth.vo;

public class SuccessVO {

    private boolean success;

    public SuccessVO(boolean success) {
        this.success = success;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }
}

